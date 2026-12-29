from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ISLSignAnimation(Base):
    __tablename__ = "isl_sign_animations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    english_word: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    hindi_word: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    category: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    isl_meaning: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    left_hand_config: Mapped[str] = mapped_column(String(160), nullable=False)
    right_hand_config: Mapped[str] = mapped_column(String(160), nullable=False)
    movement_type: Mapped[str] = mapped_column(String(32), default="dynamic", nullable=False)
    facial_expression: Mapped[str] = mapped_column(String(120), default="Neutral / Warm", nullable=False)
    dataset_source: Mapped[str] = mapped_column(String(160), default="ISLRTC Official Curriculum", nullable=False)
    licence: Mapped[str] = mapped_column(String(80), default="Educational / ISLRTC Reference", nullable=False)
    verification_status: Mapped[str] = mapped_column(String(32), default="verified", nullable=False)
    animation_keyframes: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ISLAvatarPreference(Base):
    __tablename__ = "isl_avatar_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True, nullable=False
    )
    background_theme: Mapped[str] = mapped_column(String(32), default="lavender", nullable=False)
    avatar_scale: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    playback_speed: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    camera_preset: Mapped[str] = mapped_column(String(32), default="front", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ISLAvatarFavorite(Base):
    __tablename__ = "isl_avatar_favorites"
    __table_args__ = (UniqueConstraint("user_id", "sign_id", name="uq_isl_avatar_fav"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sign_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("isl_sign_animations.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ISLAvatarHistory(Base):
    __tablename__ = "isl_avatar_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sign_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("isl_sign_animations.id", ondelete="CASCADE"), nullable=False
    )
    viewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ISLAvatarPracticeSession(Base):
    __tablename__ = "isl_avatar_practice_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sign_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("isl_sign_animations.id", ondelete="CASCADE"), nullable=False
    )
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
