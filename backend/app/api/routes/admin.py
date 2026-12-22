from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import require_roles
from app.core.database import get_db
from app.models.admin import (
    AdminAuditLog,
    ModerationAction,
    VerificationReview,
)
from app.models.auth import Profile, Role, User, UserRole
from app.models.career import CareerCompany, CareerJob
from app.models.communication import CommunicationSession
from app.models.community import CommunityPost, CommunityReport
from app.models.education import EducationCourse
from app.models.emergency import EmergencyRequest
from app.models.recognition import RecognitionSession
from app.schemas.admin import (
    CoursePublishRequest,
    ReportActionRequest,
    UserRolesUpdateRequest,
    UserStatusUpdateRequest,
    VerificationDecisionRequest,
)
from app.schemas.auth import MessageResponse

router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"],
    dependencies=[Depends(require_roles("Administrator"))],
)


def _log_audit(
    db: Session,
    *,
    admin_id: str,
    action: str,
    target_resource: str,
    target_id: str,
    reason: str = "",
    metadata_json: dict | None = None,
) -> None:
    db.add(
        AdminAuditLog(
            admin_id=admin_id,
            action=action,
            target_resource=target_resource,
            target_id=target_id,
            reason=reason,
            metadata_json=metadata_json or {},
        )
    )


def _active_admin_count(db: Session) -> int:
    admin_role = db.scalars(select(Role).where(Role.name == "Administrator")).first()
    if not admin_role:
        return 0
    admin_user_ids = list(
        db.scalars(
            select(UserRole.user_id).where(UserRole.role_id == admin_role.id)
        ).all()
    )
    if not admin_user_ids:
        return 0
    return (
        db.scalar(
            select(func.count())
            .select_from(User)
            .where(User.id.in_(admin_user_ids), User.is_active.is_(True))
        )
        or 0
    )


@router.get("/overview")
def get_admin_overview(db: Session = Depends(get_db)) -> dict:
    total_users = db.scalar(select(func.count()).select_from(User)) or 0
    active_users = (
        db.scalar(select(func.count()).select_from(User).where(User.is_active.is_(True)))
        or 0
    )
    deaf_users = (
        db.scalar(
            select(func.count()).select_from(Profile).where(Profile.user_type == "Deaf")
        )
        or 0
    )
    hoh_users = (
        db.scalar(
            select(func.count())
            .select_from(Profile)
            .where(Profile.user_type == "Hard-of-Hearing")
        )
        or 0
    )
    hearing_users = (
        db.scalar(
            select(func.count())
            .select_from(Profile)
            .where(Profile.user_type == "Hearing")
        )
        or 0
    )
    total_courses = db.scalar(select(func.count()).select_from(EducationCourse)) or 0
    total_posts = db.scalar(select(func.count()).select_from(CommunityPost)) or 0
    pending_reports = (
        db.scalar(
            select(func.count())
            .select_from(CommunityReport)
            .where(CommunityReport.status == "pending")
        )
        or 0
    )
    pending_verifications = (
        db.scalar(
            select(func.count())
            .select_from(VerificationReview)
            .where(VerificationReview.status == "pending")
        )
        or 0
    )
    verified_employers = (
        db.scalar(
            select(func.count())
            .select_from(CareerCompany)
            .where(CareerCompany.is_verified.is_(True))
        )
        or 0
    )

    return {
        "total_users": total_users,
        "active_users": active_users,
        "deaf_users": deaf_users,
        "hard_of_hearing_users": hoh_users,
        "hearing_users": hearing_users,
        "verified_employers": verified_employers,
        "total_courses": total_courses,
        "total_posts": total_posts,
        "pending_reports": pending_reports,
        "pending_verifications": pending_verifications,
    }


@router.get("/users")
def list_users(
    search: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[dict]:
    users = list(
        db.scalars(
            select(User)
            .options(
                joinedload(User.profile),
                joinedload(User.user_roles).joinedload(UserRole.role),
            )
            .order_by(desc(User.created_at))
            .limit(limit)
            .offset(offset)
        )
        .unique()
        .all()
    )
    results = []
    for u in users:
        name = u.profile.full_name if u.profile else ""
        if search and search.lower() not in u.email.lower() and search.lower() not in name.lower():
            continue
        results.append(
            {
                "id": u.id,
                "email": u.email,
                "full_name": name,
                "user_type": u.profile.user_type if u.profile else "Unknown",
                "is_active": u.is_active,
                "roles": [ur.role.name for ur in u.user_roles if ur.role],
                "created_at": u.created_at,
            }
        )
    return results


@router.put("/users/{user_id}/status", response_model=MessageResponse)
def update_user_status(
    user_id: str,
    payload: UserStatusUpdateRequest,
    current_admin: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    user = db.scalars(
        select(User)
        .options(joinedload(User.user_roles).joinedload(UserRole.role))
        .where(User.id == user_id)
    ).unique().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    is_admin = any(ur.role and ur.role.name == "Administrator" for ur in user.user_roles)
    if is_admin and not payload.is_active and _active_admin_count(db) <= 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate the last active Administrator.",
        )

    user.is_active = payload.is_active
    _log_audit(
        db,
        admin_id=current_admin.id,
        action="update_user_status",
        target_resource="user",
        target_id=user.id,
        reason=payload.reason,
        metadata_json={"is_active": payload.is_active},
    )
    db.commit()
    return MessageResponse(message="User status updated.")


@router.put("/users/{user_id}/roles", response_model=MessageResponse)
def update_user_roles(
    user_id: str,
    payload: UserRolesUpdateRequest,
    current_admin: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    user = db.scalars(
        select(User)
        .options(joinedload(User.user_roles).joinedload(UserRole.role))
        .where(User.id == user_id)
    ).unique().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    was_admin = any(ur.role and ur.role.name == "Administrator" for ur in user.user_roles)
    if was_admin and "Administrator" not in payload.roles and _active_admin_count(db) <= 1:
        raise HTTPException(
            status_code=400,
            detail="Cannot remove Administrator role from the last active Administrator.",
        )

    roles_map = {r.name: r for r in db.scalars(select(Role)).all()}
    for ur in list(user.user_roles):
        db.delete(ur)
    db.flush()

    for r_name in set(payload.roles):
        if r_name in roles_map:
            db.add(UserRole(user_id=user.id, role_id=roles_map[r_name].id))

    _log_audit(
        db,
        admin_id=current_admin.id,
        action="update_user_roles",
        target_resource="user",
        target_id=user.id,
        reason=payload.reason,
        metadata_json={"roles": payload.roles},
    )
    db.commit()
    return MessageResponse(message="User roles updated.")


@router.get("/verifications")
def list_verifications(db: Session = Depends(get_db)) -> list[dict]:
    rows = list(
        db.scalars(
            select(VerificationReview).order_by(desc(VerificationReview.created_at))
        ).all()
    )
    return [
        {
            "id": r.id,
            "applicant_id": r.applicant_id,
            "review_type": r.review_type,
            "status": r.status,
            "notes": r.notes,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.post("/verifications/{review_id}/decision", response_model=MessageResponse)
def decide_verification(
    review_id: str,
    payload: VerificationDecisionRequest,
    current_admin: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    review = db.scalars(
        select(VerificationReview).where(VerificationReview.id == review_id)
    ).first()
    if not review:
        raise HTTPException(status_code=404, detail="Verification review not found.")

    review.status = payload.decision
    review.notes = payload.notes
    review.reviewed_by = current_admin.id

    if payload.decision == "approved":
        role_name = "Teacher" if review.review_type == "teacher" else "Employer"
        role = db.scalars(select(Role).where(Role.name == role_name)).first()
        if role:
            exists = db.scalars(
                select(UserRole).where(
                    UserRole.user_id == review.applicant_id,
                    UserRole.role_id == role.id,
                )
            ).first()
            if not exists:
                db.add(UserRole(user_id=review.applicant_id, role_id=role.id))

    _log_audit(
        db,
        admin_id=current_admin.id,
        action=f"verification_{payload.decision}",
        target_resource="verification_review",
        target_id=review.id,
        reason=payload.notes,
    )
    db.commit()
    return MessageResponse(message=f"Verification {payload.decision}.")


@router.get("/courses")
def list_admin_courses(db: Session = Depends(get_db)) -> list[dict]:
    rows = list(
        db.scalars(
            select(EducationCourse).order_by(desc(EducationCourse.created_at))
        ).all()
    )
    return [
        {
            "id": c.id,
            "title": c.title,
            "subject": c.subject,
            "category": c.category,
            "is_published": c.is_published,
            "created_at": c.created_at,
        }
        for c in rows
    ]


@router.put("/courses/{course_id}/publish", response_model=MessageResponse)
def toggle_course_publish(
    course_id: str,
    payload: CoursePublishRequest,
    current_admin: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    course = db.scalars(
        select(EducationCourse).where(EducationCourse.id == course_id)
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    course.is_published = payload.is_published
    _log_audit(
        db,
        admin_id=current_admin.id,
        action="course_publish_toggle",
        target_resource="education_course",
        target_id=course.id,
        reason=payload.reason,
        metadata_json={"is_published": payload.is_published},
    )
    db.commit()
    return MessageResponse(message="Course publish status updated.")


@router.get("/reports")
def list_reports(db: Session = Depends(get_db)) -> list[dict]:
    rows = list(
        db.scalars(
            select(CommunityReport).order_by(desc(CommunityReport.created_at))
        ).all()
    )
    return [
        {
            "id": r.id,
            "target_type": r.target_type,
            "target_id": r.target_id,
            "reason": r.reason,
            "status": r.status,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.put("/reports/{report_id}", response_model=MessageResponse)
def resolve_report(
    report_id: str,
    payload: ReportActionRequest,
    current_admin: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    report = db.scalars(
        select(CommunityReport).where(CommunityReport.id == report_id)
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")

    report.status = payload.status
    if payload.hide_content and report.target_type == "post":
        post = db.scalars(
            select(CommunityPost).where(CommunityPost.id == report.target_id)
        ).first()
        if post:
            post.is_hidden = True

    db.add(
        ModerationAction(
            moderator_id=current_admin.id,
            target_type=report.target_type,
            target_id=report.target_id,
            action=payload.status,
            reason=payload.notes,
        )
    )
    _log_audit(
        db,
        admin_id=current_admin.id,
        action="moderate_report",
        target_resource="community_report",
        target_id=report.id,
        reason=payload.notes,
    )
    db.commit()
    return MessageResponse(message="Report updated.")


@router.get("/analytics")
def get_analytics(db: Session = Depends(get_db)) -> dict:
    return {
        "communication_sessions": db.scalar(
            select(func.count()).select_from(CommunicationSession)
        )
        or 0,
        "recognition_sessions": db.scalar(
            select(func.count()).select_from(RecognitionSession)
        )
        or 0,
        "education_courses": db.scalar(
            select(func.count()).select_from(EducationCourse)
        )
        or 0,
        "career_jobs": db.scalar(select(func.count()).select_from(CareerJob)) or 0,
        "community_posts": db.scalar(select(func.count()).select_from(CommunityPost))
        or 0,
    }


@router.get("/ai-models")
def get_ai_monitoring(db: Session = Depends(get_db)) -> dict:
    inference_sessions = (
        db.scalar(select(func.count()).select_from(RecognitionSession)) or 0
    )
    try:
        from ml.isl_recognition.inference import list_available_models

        models = list_available_models()
    except Exception:
        models = []
    return {
        "models_available": len(models) > 0,
        "models": models,
        "saved_recognition_sessions": inference_sessions,
    }


@router.get("/emergency")
def get_emergency_monitoring(
    current_admin: User = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> dict:
    """Least-privilege summary: does not expose precise user coordinates."""
    rows = list(
        db.scalars(
            select(EmergencyRequest).order_by(desc(EmergencyRequest.created_at)).limit(20)
        ).all()
    )
    _log_audit(
        db,
        admin_id=current_admin.id,
        action="view_emergency_monitoring",
        target_resource="emergency_requests",
        target_id="summary",
    )
    db.commit()
    return {
        "total_requests": len(rows),
        "items": [
            {
                "id": r.id,
                "emergency_type": r.emergency_type,
                "status": r.status,
                "location_shared": r.location_shared,
                "created_at": r.created_at,
            }
            for r in rows
        ],
    }


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = list(
        db.scalars(
            select(AdminAuditLog)
            .order_by(desc(AdminAuditLog.created_at))
            .limit(limit)
            .offset(offset)
        ).all()
    )
    return [
        {
            "id": l.id,
            "admin_id": l.admin_id,
            "action": l.action,
            "target_resource": l.target_resource,
            "target_id": l.target_id,
            "result": l.result,
            "reason": l.reason,
            "created_at": l.created_at,
        }
        for l in rows
    ]
