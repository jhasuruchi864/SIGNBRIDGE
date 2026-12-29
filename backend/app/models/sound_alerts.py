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


class SoundAlertPreference(Base):
    __tablename__ = "sound_alert_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    enabled_categories: Mapped[list[str]] = mapped_column(
        JSON,
        default=lambda: ["doorbell", "smoke_alarm", "emergency_siren", "baby_crying", "door_knocking"],
    )
    confidence_threshold: Mapped[float] = mapped_column(Float, default=0.7)
    cooldown_seconds: Mapped[int] = mapped_column(Integer, default=10)
    enable_in_app_alerts: Mapped[bool] = mapped_column(Boolean, default=True)
    enable_browser_push: Mapped[bool] = mapped_column(Boolean, default=False)
    enable_vibration: Mapped[bool] = mapped_column(Boolean, default=True)
    visual_alert_style: Mapped[str] = mapped_column(String(32), default="banner")  # banner, high_contrast, modal
    quiet_hours_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    quiet_hours_start: Mapped[str] = mapped_column(String(8), default="22:00")
    quiet_hours_end: Mapped[str] = mapped_column(String(8), default="07:00")
    store_history: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class SoundMonitoringSession(Base):
    __tablename__ = "sound_monitoring_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(24), default="active")  # active, stopped
    device_label: Mapped[str] = mapped_column(String(120), default="Browser Microphone")
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SoundAlertEvent(Base):
    __tablename__ = "sound_alert_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    session_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("sound_monitoring_sessions.id", ondelete="SET NULL"), nullable=True, index=True
    )
    category: Mapped[str] = mapped_column(String(64), index=True)
    description: Mapped[str] = mapped_column(Text)
    confidence: Mapped[float] = mapped_column(Float, default=0.0)
    model_version: Mapped[str] = mapped_column(String(64), default="unconfigured")
    status: Mapped[str] = mapped_column(String(24), default="active")  # active, dismissed, uncertain
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
