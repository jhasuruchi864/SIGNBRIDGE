from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.dashboard import LearningProgress, Notification, UserActivity
from app.schemas.dashboard import (
    ActivitiesResponse,
    ActivityItem,
    DashboardOverviewResponse,
    LearningLessonItem,
    LearningSummary,
    NotificationItem,
    NotificationsResponse,
    RecommendationItem,
    RecommendationsResponse,
)
from app.services.auth_service import serialize_user

router = APIRouter(tags=["Dashboard"])


@router.get("/dashboard/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardOverviewResponse:
    """Return authenticated user profile, real learning progress, and unread count."""
    lessons = list(
        db.scalars(
            select(LearningProgress)
            .where(LearningProgress.user_id == current_user.id)
            .order_by(desc(LearningProgress.updated_at))
        ).all()
    )

    courses = {lesson.course_title for lesson in lessons}
    completed_count = sum(1 for lesson in lessons if lesson.completed)
    avg_progress = (
        round(sum(lesson.progress_percent for lesson in lessons) / len(lessons))
        if lessons
        else 0
    )

    lesson_items = [
        LearningLessonItem(
            id=item.id,
            course_title=item.course_title,
            lesson_title=item.lesson_title,
            completed=item.completed,
            saved=item.saved,
            progress_percent=item.progress_percent,
            updated_at=item.updated_at,
        )
        for item in lessons
    ]

    unread_count = len(
        list(
            db.scalars(
                select(Notification).where(
                    Notification.user_id == current_user.id,
                    Notification.is_read.is_(False),
                )
            ).all()
        )
    )

    return DashboardOverviewResponse(
        user=serialize_user(current_user),
        learning=LearningSummary(
            enrolled_courses=len(courses),
            completed_lessons=completed_count,
            progress_percent=avg_progress,
            recent_lessons=lesson_items[:4],
            saved_lessons=[item for item in lesson_items if item.saved][:4],
        ),
        unread_notifications_count=unread_count,
    )


@router.get("/dashboard/activities", response_model=ActivitiesResponse)
def get_dashboard_activities(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ActivitiesResponse:
    """Return recent user-specific activities from the database."""
    rows = list(
        db.scalars(
            select(UserActivity)
            .where(UserActivity.user_id == current_user.id)
            .order_by(desc(UserActivity.created_at))
            .limit(10)
        ).all()
    )
    return ActivitiesResponse(
        items=[
            ActivityItem(
                id=row.id,
                event_type=row.event_type,
                title=row.title,
                href=row.href,
                created_at=row.created_at,
            )
            for row in rows
        ]
    )


@router.get("/dashboard/recommendations", response_model=RecommendationsResponse)
def get_dashboard_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecommendationsResponse:
    """Return personalized recommendations based on user profile & DB state."""
    lessons = list(
        db.scalars(
            select(LearningProgress).where(LearningProgress.user_id == current_user.id)
        ).all()
    )
    if not lessons:
        return RecommendationsResponse(items=[])

    return RecommendationsResponse(
        items=[
            RecommendationItem(
                id=lesson.id,
                category="Continue Learning",
                title=lesson.lesson_title,
                description=f"Course: {lesson.course_title} ({lesson.progress_percent}% complete)",
                href="/dashboard/learning",
            )
            for lesson in lessons[:4]
        ]
    )


@router.get("/notifications", response_model=NotificationsResponse)
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationsResponse:
    """Return user-specific notifications."""
    rows = list(
        db.scalars(
            select(Notification)
            .where(Notification.user_id == current_user.id)
            .order_by(desc(Notification.created_at))
            .limit(15)
        ).all()
    )
    unread_count = sum(1 for row in rows if not row.is_read)
    return NotificationsResponse(
        items=[
            NotificationItem(
                id=row.id,
                category=row.category,
                title=row.title,
                message=row.message,
                is_read=row.is_read,
                created_at=row.created_at,
            )
            for row in rows
        ],
        unread_count=unread_count,
    )


@router.patch("/notifications/{notification_id}/read", response_model=NotificationItem)
def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationItem:
    """Mark a notification belonging to the current user as read."""
    notification = db.scalars(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    ).first()
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return NotificationItem(
        id=notification.id,
        category=notification.category,
        title=notification.title,
        message=notification.message,
        is_read=notification.is_read,
        created_at=notification.created_at,
    )
