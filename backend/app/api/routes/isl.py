from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.isl import (
    ISLAchievement,
    ISLCertificate,
    ISLCourse,
    ISLEnrollment,
    ISLLesson,
    ISLLessonProgress,
    ISLQuiz,
    ISLQuizAttempt,
    ISLUserAchievement,
)
from app.schemas.auth import MessageResponse
from app.schemas.isl import (
    AchievementItem,
    CertificateItem,
    CourseDetailResponse,
    CourseListItem,
    ISLProgressResponse,
    LessonDetailResponse,
    LessonSummary,
    QuizDetailResponse,
    QuizQuestionFeedback,
    QuizQuestionPublic,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from app.services.isl_seed import ensure_isl_seed_data

router = APIRouter(prefix="/isl", tags=["ISL Academy"])


def _award_achievement(db: Session, user_id: str, code: str) -> None:
    ach = db.scalars(select(ISLAchievement).where(ISLAchievement.code == code)).first()
    if not ach:
        return
    exists = db.scalars(
        select(ISLUserAchievement).where(
            ISLUserAchievement.user_id == user_id,
            ISLUserAchievement.achievement_id == ach.id,
        )
    ).first()
    if not exists:
        db.add(ISLUserAchievement(user_id=user_id, achievement_id=ach.id))


def _maybe_issue_certificate(db: Session, user_id: str, course_id: str) -> None:
    lessons = list(
        db.scalars(select(ISLLesson).where(ISLLesson.course_id == course_id)).all()
    )
    if not lessons:
        return
    lesson_ids = {l.id for l in lessons}
    completed_ids = set(
        db.scalars(
            select(ISLLessonProgress.lesson_id).where(
                ISLLessonProgress.user_id == user_id,
                ISLLessonProgress.lesson_id.in_(lesson_ids),
                ISLLessonProgress.completed.is_(True),
            )
        ).all()
    )
    if len(completed_ids) < len(lesson_ids):
        return

    quiz = db.scalars(select(ISLQuiz).where(ISLQuiz.course_id == course_id)).first()
    if quiz:
        passed_attempt = db.scalars(
            select(ISLQuizAttempt).where(
                ISLQuizAttempt.user_id == user_id,
                ISLQuizAttempt.quiz_id == quiz.id,
                ISLQuizAttempt.passed.is_(True),
            )
        ).first()
        if not passed_attempt:
            return

    existing_cert = db.scalars(
        select(ISLCertificate).where(
            ISLCertificate.user_id == user_id,
            ISLCertificate.course_id == course_id,
        )
    ).first()
    if not existing_cert:
        db.add(
            ISLCertificate(
                user_id=user_id,
                course_id=course_id,
                certificate_code=f"SB-ISL-{str(uuid4())[:8].upper()}",
            )
        )
        _award_achievement(db, user_id, "course_graduate")


@router.get("/courses", response_model=list[CourseListItem])
def list_courses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CourseListItem]:
    ensure_isl_seed_data(db)
    courses = list(
        db.scalars(
            select(ISLCourse)
            .options(joinedload(ISLCourse.lessons), joinedload(ISLCourse.quizzes))
            .order_by(ISLCourse.order_index)
        )
        .unique()
        .all()
    )
    enrolled_ids = set(
        db.scalars(
            select(ISLEnrollment.course_id).where(
                ISLEnrollment.user_id == current_user.id
            )
        ).all()
    )
    completed_lesson_ids = set(
        db.scalars(
            select(ISLLessonProgress.lesson_id).where(
                ISLLessonProgress.user_id == current_user.id,
                ISLLessonProgress.completed.is_(True),
            )
        ).all()
    )

    return [
        CourseListItem(
            id=c.id,
            slug=c.slug,
            title=c.title,
            level=c.level,
            description=c.description,
            estimated_minutes=c.estimated_minutes,
            lessons_count=len(c.lessons),
            completed_lessons=sum(
                1 for l in c.lessons if l.id in completed_lesson_ids
            ),
            enrolled=c.id in enrolled_ids,
            quiz_id=c.quizzes[0].id if c.quizzes else None,
        )
        for c in courses
    ]


@router.get("/courses/{course_id}", response_model=CourseDetailResponse)
def get_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CourseDetailResponse:
    ensure_isl_seed_data(db)
    course = (
        db.scalars(
            select(ISLCourse)
            .options(joinedload(ISLCourse.lessons), joinedload(ISLCourse.quizzes))
            .where(ISLCourse.id == course_id)
        )
        .unique()
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    enrolled = (
        db.scalars(
            select(ISLEnrollment).where(
                ISLEnrollment.user_id == current_user.id,
                ISLEnrollment.course_id == course.id,
            )
        ).first()
        is not None
    )
    completed_ids = set(
        db.scalars(
            select(ISLLessonProgress.lesson_id).where(
                ISLLessonProgress.user_id == current_user.id,
                ISLLessonProgress.completed.is_(True),
            )
        ).all()
    )
    sorted_lessons = sorted(course.lessons, key=lambda l: l.order_index)
    return CourseDetailResponse(
        id=course.id,
        slug=course.slug,
        title=course.title,
        level=course.level,
        description=course.description,
        estimated_minutes=course.estimated_minutes,
        lessons_count=len(sorted_lessons),
        completed_lessons=sum(1 for l in sorted_lessons if l.id in completed_ids),
        enrolled=enrolled,
        quiz_id=course.quizzes[0].id if course.quizzes else None,
        lessons=[
            LessonSummary(
                id=l.id,
                title=l.title,
                duration_minutes=l.duration_minutes,
                order_index=l.order_index,
                completed=l.id in completed_ids,
            )
            for l in sorted_lessons
        ],
    )


@router.post("/courses/{course_id}/enroll", response_model=MessageResponse)
def enroll_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    ensure_isl_seed_data(db)
    course = db.scalars(select(ISLCourse).where(ISLCourse.id == course_id)).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    existing = db.scalars(
        select(ISLEnrollment).where(
            ISLEnrollment.user_id == current_user.id,
            ISLEnrollment.course_id == course.id,
        )
    ).first()
    if not existing:
        db.add(ISLEnrollment(user_id=current_user.id, course_id=course.id))
        db.commit()
    return MessageResponse(message=f"Enrolled in {course.title}.")


@router.get("/lessons/{lesson_id}", response_model=LessonDetailResponse)
def get_lesson(
    lesson_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LessonDetailResponse:
    ensure_isl_seed_data(db)
    lesson = (
        db.scalars(
            select(ISLLesson)
            .options(joinedload(ISLLesson.course).joinedload(ISLCourse.lessons))
            .where(ISLLesson.id == lesson_id)
        )
        .unique()
        .first()
    )
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")

    completed = (
        db.scalars(
            select(ISLLessonProgress).where(
                ISLLessonProgress.user_id == current_user.id,
                ISLLessonProgress.lesson_id == lesson.id,
                ISLLessonProgress.completed.is_(True),
            )
        ).first()
        is not None
    )

    siblings = sorted(lesson.course.lessons, key=lambda l: l.order_index)
    idx = next((i for i, l in enumerate(siblings) if l.id == lesson.id), 0)
    prev_id = siblings[idx - 1].id if idx > 0 else None
    next_id = siblings[idx + 1].id if idx + 1 < len(siblings) else None

    return LessonDetailResponse(
        id=lesson.id,
        course_id=lesson.course_id,
        course_title=lesson.course.title,
        title=lesson.title,
        introduction=lesson.introduction,
        objectives=lesson.objectives,
        explanation=lesson.explanation,
        practice_activity=lesson.practice_activity,
        media_reference=lesson.media_reference,
        transcript=lesson.transcript,
        duration_minutes=lesson.duration_minutes,
        order_index=lesson.order_index,
        completed=completed,
        prev_lesson_id=prev_id,
        next_lesson_id=next_id,
    )


@router.post("/lessons/{lesson_id}/complete", response_model=MessageResponse)
def complete_lesson(
    lesson_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    lesson = db.scalars(select(ISLLesson).where(ISLLesson.id == lesson_id)).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found.")

    # Auto-enroll if not yet enrolled
    enrolled = db.scalars(
        select(ISLEnrollment).where(
            ISLEnrollment.user_id == current_user.id,
            ISLEnrollment.course_id == lesson.course_id,
        )
    ).first()
    if not enrolled:
        db.add(ISLEnrollment(user_id=current_user.id, course_id=lesson.course_id))

    progress = db.scalars(
        select(ISLLessonProgress).where(
            ISLLessonProgress.user_id == current_user.id,
            ISLLessonProgress.lesson_id == lesson.id,
        )
    ).first()
    if not progress:
        db.add(
            ISLLessonProgress(
                user_id=current_user.id, lesson_id=lesson.id, completed=True
            )
        )
    else:
        progress.completed = True

    _award_achievement(db, current_user.id, "first_lesson")
    db.flush()
    _maybe_issue_certificate(db, current_user.id, lesson.course_id)
    db.commit()
    return MessageResponse(message="Lesson marked as complete.")


@router.get("/progress", response_model=ISLProgressResponse)
def get_isl_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ISLProgressResponse:
    ensure_isl_seed_data(db)
    all_lessons = list(db.scalars(select(ISLLesson)).all())
    completed_ids = set(
        db.scalars(
            select(ISLLessonProgress.lesson_id).where(
                ISLLessonProgress.user_id == current_user.id,
                ISLLessonProgress.completed.is_(True),
            )
        ).all()
    )
    enrolled_count = len(
        list(
            db.scalars(
                select(ISLEnrollment).where(ISLEnrollment.user_id == current_user.id)
            ).all()
        )
    )
    passed_quizzes = len(
        {
            a.quiz_id
            for a in db.scalars(
                select(ISLQuizAttempt).where(
                    ISLQuizAttempt.user_id == current_user.id,
                    ISLQuizAttempt.passed.is_(True),
                )
            ).all()
        }
    )
    certs_count = len(
        list(
            db.scalars(
                select(ISLCertificate).where(ISLCertificate.user_id == current_user.id)
            ).all()
        )
    )
    learning_minutes = sum(
        l.duration_minutes for l in all_lessons if l.id in completed_ids
    )
    total = len(all_lessons)
    completed_count = len(completed_ids)
    overall_percent = round((completed_count / total) * 100) if total else 0
    level = (
        "Advanced"
        if overall_percent >= 70
        else "Intermediate"
        if overall_percent >= 35
        else "Beginner"
    )

    return ISLProgressResponse(
        enrolled_courses=enrolled_count,
        completed_lessons=completed_count,
        total_lessons=total,
        overall_percent=overall_percent,
        passed_quizzes=passed_quizzes,
        learning_minutes=learning_minutes,
        current_level=level,
        certificates_count=certs_count,
    )


@router.get("/quizzes/{quiz_id}", response_model=QuizDetailResponse)
def get_quiz(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizDetailResponse:
    ensure_isl_seed_data(db)
    quiz = (
        db.scalars(
            select(ISLQuiz)
            .options(joinedload(ISLQuiz.questions))
            .where(ISLQuiz.id == quiz_id)
        )
        .unique()
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    return QuizDetailResponse(
        id=quiz.id,
        course_id=quiz.course_id,
        title=quiz.title,
        passing_score=quiz.passing_score,
        time_limit_seconds=quiz.time_limit_seconds,
        questions=[
            QuizQuestionPublic(
                id=q.id,
                question_type=q.question_type,
                prompt=q.prompt,
                options=q.options,
            )
            for q in quiz.questions
        ],
    )


@router.post("/quizzes/{quiz_id}/submit", response_model=QuizSubmitResponse)
def submit_quiz(
    quiz_id: str,
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizSubmitResponse:
    quiz = (
        db.scalars(
            select(ISLQuiz)
            .options(joinedload(ISLQuiz.questions))
            .where(ISLQuiz.id == quiz_id)
        )
        .unique()
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    total = len(quiz.questions)
    correct_count = 0
    feedback: list[QuizQuestionFeedback] = []

    for q in quiz.questions:
        given = payload.answers.get(q.id, "")
        is_correct = given == q.correct_answer
        if is_correct:
            correct_count += 1
        feedback.append(
            QuizQuestionFeedback(
                question_id=q.id,
                correct=is_correct,
                correct_answer=q.correct_answer,
                explanation=q.explanation,
            )
        )

    score = round((correct_count / total) * 100) if total else 0
    passed = score >= quiz.passing_score

    db.add(
        ISLQuizAttempt(
            user_id=current_user.id,
            quiz_id=quiz.id,
            score=score,
            passed=passed,
        )
    )
    if passed:
        _award_achievement(db, current_user.id, "quiz_master")
        db.flush()
        _maybe_issue_certificate(db, current_user.id, quiz.course_id)
    db.commit()

    return QuizSubmitResponse(
        score=score,
        passed=passed,
        total_questions=total,
        correct_count=correct_count,
        feedback=feedback,
    )


@router.get("/achievements", response_model=list[AchievementItem])
def get_achievements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AchievementItem]:
    ensure_isl_seed_data(db)
    all_ach = list(db.scalars(select(ISLAchievement)).all())
    earned_map = {
        ua.achievement_id: ua.earned_at
        for ua in db.scalars(
            select(ISLUserAchievement).where(
                ISLUserAchievement.user_id == current_user.id
            )
        ).all()
    }
    return [
        AchievementItem(
            id=a.id,
            code=a.code,
            title=a.title,
            description=a.description,
            earned=a.id in earned_map,
            earned_at=earned_map.get(a.id),
        )
        for a in all_ach
    ]


@router.get("/certificates", response_model=list[CertificateItem])
def get_certificates(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CertificateItem]:
    certs = list(
        db.scalars(
            select(ISLCertificate).where(ISLCertificate.user_id == current_user.id)
        ).all()
    )
    courses = {
        c.id: c.title for c in db.scalars(select(ISLCourse)).all()
    }
    return [
        CertificateItem(
            id=cert.id,
            course_id=cert.course_id,
            course_title=courses.get(cert.course_id, "ISL Course"),
            certificate_code=cert.certificate_code,
            issued_at=cert.issued_at,
        )
        for cert in certs
    ]


@router.get("/certificates/{certificate_id}/download")
def download_certificate(
    certificate_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    cert = db.scalars(
        select(ISLCertificate).where(
            ISLCertificate.id == certificate_id,
            ISLCertificate.user_id == current_user.id,
        )
    ).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found.")

    course = db.scalars(select(ISLCourse).where(ISLCourse.id == cert.course_id)).first()
    course_title = course.title if course else "ISL Course"
    learner_name = (
        current_user.profile.full_name if current_user.profile else current_user.email
    )

    content = (
        "============================================================\n"
        "              SIGNBRIDGE ISL LEARNING ACADEMY               \n"
        "          PLATFORM-ISSUED LEARNING CERTIFICATE              \n"
        "============================================================\n\n"
        f"Certificate ID : {cert.certificate_code}\n"
        f"Awarded To     : {learner_name}\n"
        f"Course         : {course_title}\n"
        f"Issued On      : {cert.issued_at.strftime('%Y-%m-%d')}\n\n"
        "Note: This is a SignBridge platform-issued learning certificate,\n"
        "not a government accreditation.\n"
    )
    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="signbridge-certificate-{cert.certificate_code}.txt"'
        },
    )
