from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_roles
from app.core.database import get_db
from app.models.auth import User
from app.models.dashboard import Notification
from app.models.education import (
    AssignmentFeedback,
    AssignmentSubmission,
    CourseAnnouncement,
    CourseEnrollment,
    EducationAssignment,
    EducationCourse,
)
from app.schemas.auth import MessageResponse
from app.schemas.education import (
    AnnouncementCreateRequest,
    AnnouncementResponse,
    AssignmentCreateRequest,
    AssignmentResponse,
    CourseCreateRequest,
    CourseResponse,
    CourseUpdateRequest,
    EducationProgressResponse,
    GradeSubmissionRequest,
    SubmissionCreateRequest,
    SubmissionResponse,
)

router = APIRouter(prefix="/education", tags=["Education Portal"])


def _is_teacher_or_admin(user: User) -> bool:
    roles = {ur.role.name for ur in user.user_roles if ur.role is not None}
    return bool(roles.intersection({"Teacher", "Administrator"}))


def _serialize_course(
    course: EducationCourse,
    enrolled_map: dict[str, int],
) -> CourseResponse:
    return CourseResponse(
        id=course.id,
        teacher_id=course.teacher_id,
        title=course.title,
        description=course.description,
        subject=course.subject,
        category=course.category,
        thumbnail_url=course.thumbnail_url,
        objectives=course.objectives,
        is_published=course.is_published,
        enrolled=course.id in enrolled_map,
        progress_percent=enrolled_map.get(course.id, 0),
        created_at=course.created_at,
    )


@router.get("/courses", response_model=list[CourseResponse])
def list_courses(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CourseResponse]:
    stmt = select(EducationCourse)
    if not _is_teacher_or_admin(current_user):
        stmt = stmt.where(EducationCourse.is_published.is_(True))
    if category:
        stmt = stmt.where(EducationCourse.category == category)
    if search:
        pattern = f"%{search}%"
        stmt = stmt.where(
            or_(
                EducationCourse.title.ilike(pattern),
                EducationCourse.description.ilike(pattern),
            )
        )
    courses = list(
        db.scalars(
            stmt.order_by(desc(EducationCourse.created_at)).limit(limit).offset(offset)
        ).all()
    )
    enrolled_map = {
        e.course_id: e.progress_percent
        for e in db.scalars(
            select(CourseEnrollment).where(
                CourseEnrollment.user_id == current_user.id
            )
        ).all()
    }
    return [_serialize_course(c, enrolled_map) for c in courses]


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = db.scalars(
        select(EducationCourse).where(EducationCourse.id == course_id)
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    if not course.is_published and not _is_teacher_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Course is not published.")
    enrolled = db.scalars(
        select(CourseEnrollment).where(
            CourseEnrollment.user_id == current_user.id,
            CourseEnrollment.course_id == course.id,
        )
    ).first()
    return _serialize_course(
        course, {course.id: enrolled.progress_percent} if enrolled else {}
    )


@router.post(
    "/courses",
    response_model=CourseResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_course(
    payload: CourseCreateRequest,
    current_user: User = Depends(require_roles("Teacher", "Administrator")),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = EducationCourse(
        teacher_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        subject=payload.subject.strip(),
        category=payload.category.strip(),
        thumbnail_url=payload.thumbnail_url,
        objectives=payload.objectives,
        is_published=payload.is_published,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return _serialize_course(course, {})


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: str,
    payload: CourseUpdateRequest,
    current_user: User = Depends(require_roles("Teacher", "Administrator")),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = db.scalars(
        select(EducationCourse).where(EducationCourse.id == course_id)
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    if course.teacher_id != current_user.id and "Administrator" not in {
        ur.role.name for ur in current_user.user_roles if ur.role
    }:
        raise HTTPException(status_code=403, detail="Not authorized to edit this course.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(course, field, value)
    db.commit()
    db.refresh(course)
    return _serialize_course(course, {})


@router.delete("/courses/{course_id}", response_model=MessageResponse)
def delete_course(
    course_id: str,
    current_user: User = Depends(require_roles("Teacher", "Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    course = db.scalars(
        select(EducationCourse).where(EducationCourse.id == course_id)
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    if course.teacher_id != current_user.id and "Administrator" not in {
        ur.role.name for ur in current_user.user_roles if ur.role
    }:
        raise HTTPException(status_code=403, detail="Not authorized to delete this course.")
    db.delete(course)
    db.commit()
    return MessageResponse(message="Course deleted.")


@router.post("/courses/{course_id}/enroll", response_model=MessageResponse)
def enroll_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    course = db.scalars(
        select(EducationCourse).where(
            EducationCourse.id == course_id, EducationCourse.is_published.is_(True)
        )
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Published course not found.")
    existing = db.scalars(
        select(CourseEnrollment).where(
            CourseEnrollment.user_id == current_user.id,
            CourseEnrollment.course_id == course.id,
        )
    ).first()
    if not existing:
        db.add(CourseEnrollment(user_id=current_user.id, course_id=course.id))
        db.commit()
    return MessageResponse(message=f"Enrolled in {course.title}.")


@router.get("/my-courses", response_model=list[CourseResponse])
def get_my_courses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CourseResponse]:
    enrollments = list(
        db.scalars(
            select(CourseEnrollment).where(
                CourseEnrollment.user_id == current_user.id
            )
        ).all()
    )
    enrolled_map = {e.course_id: e.progress_percent for e in enrollments}
    if not enrolled_map:
        return []
    courses = list(
        db.scalars(
            select(EducationCourse).where(
                EducationCourse.id.in_(list(enrolled_map.keys()))
            )
        ).all()
    )
    return [_serialize_course(c, enrolled_map) for c in courses]


@router.get("/assignments", response_model=list[AssignmentResponse])
def list_assignments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AssignmentResponse]:
    rows = list(
        db.scalars(
            select(EducationAssignment).order_by(EducationAssignment.due_at)
        ).all()
    )
    return [
        AssignmentResponse(
            id=a.id,
            course_id=a.course_id,
            title=a.title,
            description=a.description,
            instructions=a.instructions,
            due_at=a.due_at,
            max_marks=a.max_marks,
            is_published=a.is_published,
        )
        for a in rows
    ]


@router.post(
    "/assignments",
    response_model=AssignmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_assignment(
    payload: AssignmentCreateRequest,
    _: User = Depends(require_roles("Teacher", "Administrator")),
    db: Session = Depends(get_db),
) -> AssignmentResponse:
    assignment = EducationAssignment(
        course_id=payload.course_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        instructions=payload.instructions.strip(),
        due_at=payload.due_at,
        max_marks=payload.max_marks,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return AssignmentResponse(
        id=assignment.id,
        course_id=assignment.course_id,
        title=assignment.title,
        description=assignment.description,
        instructions=assignment.instructions,
        due_at=assignment.due_at,
        max_marks=assignment.max_marks,
        is_published=assignment.is_published,
    )


@router.post(
    "/assignments/{assignment_id}/submit",
    response_model=SubmissionResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_assignment(
    assignment_id: str,
    payload: SubmissionCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubmissionResponse:
    assignment = db.scalars(
        select(EducationAssignment).where(EducationAssignment.id == assignment_id)
    ).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found.")

    sub = AssignmentSubmission(
        assignment_id=assignment.id,
        student_id=current_user.id,
        answer_text=payload.answer_text.strip(),
        status="submitted",
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return SubmissionResponse(
        id=sub.id,
        assignment_id=sub.assignment_id,
        student_id=sub.student_id,
        answer_text=sub.answer_text,
        status=sub.status,
        marks_awarded=sub.marks_awarded,
        feedback=None,
        submitted_at=sub.submitted_at,
    )


@router.get("/submissions", response_model=list[SubmissionResponse])
def list_submissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SubmissionResponse]:
    stmt = select(AssignmentSubmission)
    if not _is_teacher_or_admin(current_user):
        stmt = stmt.where(AssignmentSubmission.student_id == current_user.id)
    subs = list(db.scalars(stmt.order_by(desc(AssignmentSubmission.submitted_at))).all())
    feedback_map = {
        fb.submission_id: fb.comment
        for fb in db.scalars(select(AssignmentFeedback)).all()
    }
    return [
        SubmissionResponse(
            id=s.id,
            assignment_id=s.assignment_id,
            student_id=s.student_id,
            answer_text=s.answer_text,
            status=s.status,
            marks_awarded=s.marks_awarded,
            feedback=feedback_map.get(s.id),
            submitted_at=s.submitted_at,
        )
        for s in subs
    ]


@router.put("/submissions/{submission_id}/grade", response_model=SubmissionResponse)
def grade_submission(
    submission_id: str,
    payload: GradeSubmissionRequest,
    current_user: User = Depends(require_roles("Teacher", "Administrator")),
    db: Session = Depends(get_db),
) -> SubmissionResponse:
    sub = db.scalars(
        select(AssignmentSubmission).where(AssignmentSubmission.id == submission_id)
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found.")
    sub.marks_awarded = payload.marks_awarded
    sub.status = "graded"
    if payload.comment:
        db.add(
            AssignmentFeedback(
                submission_id=sub.id,
                teacher_id=current_user.id,
                comment=payload.comment.strip(),
            )
        )
    db.commit()
    db.refresh(sub)
    return SubmissionResponse(
        id=sub.id,
        assignment_id=sub.assignment_id,
        student_id=sub.student_id,
        answer_text=sub.answer_text,
        status=sub.status,
        marks_awarded=sub.marks_awarded,
        feedback=payload.comment or None,
        submitted_at=sub.submitted_at,
    )


@router.get("/announcements", response_model=list[AnnouncementResponse])
def list_announcements(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AnnouncementResponse]:
    rows = list(
        db.scalars(
            select(CourseAnnouncement).order_by(desc(CourseAnnouncement.created_at))
        ).all()
    )
    return [
        AnnouncementResponse(
            id=a.id,
            course_id=a.course_id,
            author_id=a.author_id,
            title=a.title,
            message=a.message,
            created_at=a.created_at,
        )
        for a in rows
    ]


@router.post(
    "/announcements",
    response_model=AnnouncementResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_announcement(
    payload: AnnouncementCreateRequest,
    current_user: User = Depends(require_roles("Teacher", "Administrator")),
    db: Session = Depends(get_db),
) -> AnnouncementResponse:
    ann = CourseAnnouncement(
        course_id=payload.course_id,
        author_id=current_user.id,
        title=payload.title.strip(),
        message=payload.message.strip(),
    )
    db.add(ann)

    # Integrate with existing SignBridge Notification system for enrolled students
    enrolled_students = list(
        db.scalars(
            select(CourseEnrollment.user_id).where(
                CourseEnrollment.course_id == payload.course_id
            )
        ).all()
    )
    for student_id in enrolled_students:
        db.add(
            Notification(
                user_id=student_id,
                category="Education Announcement",
                title=ann.title,
                message=ann.message,
            )
        )

    db.commit()
    db.refresh(ann)
    return AnnouncementResponse(
        id=ann.id,
        course_id=ann.course_id,
        author_id=ann.author_id,
        title=ann.title,
        message=ann.message,
        created_at=ann.created_at,
    )


@router.get("/progress", response_model=EducationProgressResponse)
def get_education_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EducationProgressResponse:
    enrolled_count = len(
        list(
            db.scalars(
                select(CourseEnrollment).where(
                    CourseEnrollment.user_id == current_user.id
                )
            ).all()
        )
    )
    subs = list(
        db.scalars(
            select(AssignmentSubmission).where(
                AssignmentSubmission.student_id == current_user.id
            )
        ).all()
    )
    graded = [s.marks_awarded for s in subs if s.marks_awarded is not None]
    avg = round(sum(graded) / len(graded), 2) if graded else 0.0
    total_assignments = len(list(db.scalars(select(EducationAssignment)).all()))
    return EducationProgressResponse(
        enrolled_courses=enrolled_count,
        completed_assignments=len(subs),
        total_assignments=total_assignments,
        average_marks=avg,
    )
