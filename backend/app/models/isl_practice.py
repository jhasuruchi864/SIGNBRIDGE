from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


class ISLPracticeSession(Base):
    __tablename__ = "isl_practice_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    sign_id: Mapped[str] = mapped_column(String(36), ForeignKey("isl_sign_animations.id", ondelete="CASCADE"), index=True)
    mode: Mapped[str] = mapped_column(String(32), default="guided")  # guided, independent, slow_motion, challenge, two_hand, dynamic
    status: Mapped[str] = mapped_column(String(24), default="active")  # active, paused, completed
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)
    recording_consented: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ISLPracticeAttempt(Base):
    __tablename__ = "isl_practice_attempts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("isl_practice_sessions.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    sign_id: Mapped[str] = mapped_column(String(36), ForeignKey("isl_sign_animations.id", ondelete="CASCADE"), index=True)
    hands_detected: Mapped[int] = mapped_column(Integer, default=0)
    landmark_confidence: Mapped[float] = mapped_column(Float, default=0.0)
    model_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    predicted_label: Mapped[str | None] = mapped_column(String(120), nullable=True)
    recognition_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_successful: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ISLPracticeFeedback(Base):
    __tablename__ = "isl_practice_feedback"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    attempt_id: Mapped[str] = mapped_column(String(36), ForeignKey("isl_practice_attempts.id", ondelete="CASCADE"), index=True)
    category: Mapped[str] = mapped_column(String(48))  # hand_visibility, hand_configuration, movement, practice_guidance
    message: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(String(24), default="info")  # info, warning, success, unavailable
    confidence: Mapped[float] = mapped_column(Float, default=0.0)
    reference_property: Mapped[str] = mapped_column(String(64), default="general")
    suggested_correction: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ISLPracticeGoal(Base):
    __tablename__ = "isl_practice_goals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    daily_target_minutes: Mapped[int] = mapped_column(Integer, default=15)
    daily_target_signs: Mapped[int] = mapped_column(Integer, default=5)
    learning_level: Mapped[str] = mapped_column(String(24), default="beginner")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class ISLPracticeAchievement(Base):
    __tablename__ = "isl_practice_achievements"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    badge_key: Mapped[str] = mapped_column(String(64), index=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    earned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ISLPracticePreference(Base):
    __tablename__ = "isl_practice_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    show_landmark_overlay: Mapped[bool] = mapped_column(Boolean, default=True)
    enable_gamification: Mapped[bool] = mapped_column(Boolean, default=True)
    playback_speed: Mapped[float] = mapped_column(Float, default=1.0)
    preferred_mode: Mapped[str] = mapped_column(String(32), default="guided")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)
