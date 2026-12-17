from datetime import datetime
from pydantic import BaseModel

from app.schemas.auth import UserResponse


class LearningLessonItem(BaseModel):
    id: str
    course_title: str
    lesson_title: str
    completed: bool
    saved: bool
    progress_percent: int
    updated_at: datetime


class LearningSummary(BaseModel):
    enrolled_courses: int
    completed_lessons: int
    progress_percent: int
    recent_lessons: list[LearningLessonItem]
    saved_lessons: list[LearningLessonItem]


class DashboardOverviewResponse(BaseModel):
    user: UserResponse
    learning: LearningSummary
    unread_notifications_count: int


class ActivityItem(BaseModel):
    id: str
    event_type: str
    title: str
    href: str
    created_at: datetime


class ActivitiesResponse(BaseModel):
    items: list[ActivityItem]


class RecommendationItem(BaseModel):
    id: str
    category: str
    title: str
    description: str
    href: str


class RecommendationsResponse(BaseModel):
    items: list[RecommendationItem]


class NotificationItem(BaseModel):
    id: str
    category: str
    title: str
    message: str
    is_read: bool
    created_at: datetime


class NotificationsResponse(BaseModel):
    items: list[NotificationItem]
    unread_count: int
