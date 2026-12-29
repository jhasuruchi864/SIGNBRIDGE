from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.isl_avatar import ISLSignAnimation
from app.models.isl_practice import (
    ISLPracticeAchievement,
    ISLPracticeAttempt,
    ISLPracticeFeedback,
    ISLPracticeGoal,
    ISLPracticePreference,
    ISLPracticeSession,
)
from app.schemas.auth import MessageResponse
from app.services.isl_avatar_seed import ensure_isl_avatar_seed
from app.services.isl_practice_feedback import evaluate_practice_landmarks

router = APIRouter(prefix="/isl-practice", tags=["Smart ISL Practice"])


class SessionCreateRequest(BaseModel):
    sign_id: str
    mode: str = "guided"
    recording_consented: bool = False


class AttemptCreateRequest(BaseModel):
    hands_detected: int = Field(ge=0, le=2)
    landmark_confidence: float = Field(ge=0.0, le=1.0)
    sequence_frames: int = Field(default=1, ge=1, le=600)
    landmarks_normalized: list[dict[str, float]] | None = None
    duration_seconds: int = Field(default=0, ge=0, le=3600)


class FeedbackEvaluateRequest(BaseModel):
    sign_id: str
    hands_detected: int = Field(ge=0, le=2)
    landmark_confidence: float = Field(ge=0.0, le=1.0)
    sequence_frames: int = Field(default=1, ge=1, le=600)
    landmarks_normalized: list[dict[str, float]] | None = None


class GoalUpsertRequest(BaseModel):
    daily_target_minutes: int = Field(default=15, ge=5, le=180)
    daily_target_signs: int = Field(default=5, ge=1, le=50)
    learning_level: str = "beginner"


class PreferencesPatchRequest(BaseModel):
    show_landmark_overlay: bool | None = None
    enable_gamification: bool | None = None
    playback_speed: float | None = Field(default=None, ge=0.25, le=2.0)
    preferred_mode: str | None = None


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
def create_practice_session(
    payload: SessionCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_isl_avatar_seed(db)
    sign = db.get(ISLSignAnimation, payload.sign_id)
    if not sign:
        raise HTTPException(status_code=404, detail="ISL sign not found")

    session = ISLPracticeSession(
        user_id=current_user.id,
        sign_id=sign.id,
        mode=payload.mode,
        recording_consented=payload.recording_consented,
        status="active",
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {
        "id": session.id,
        "sign_id": session.sign_id,
        "mode": session.mode,
        "status": session.status,
        "recording_consented": session.recording_consented,
        "created_at": session.created_at,
    }


@router.get("/sessions")
def list_practice_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(ISLPracticeSession)
        .where(ISLPracticeSession.user_id == current_user.id)
        .order_by(desc(ISLPracticeSession.created_at))
        .limit(50)
    ).all()
    sign_ids = {r.sign_id for r in rows}
    signs = {s.id: s for s in db.scalars(select(ISLSignAnimation).where(ISLSignAnimation.id.in_(sign_ids))).all()} if sign_ids else {}
    return [
        {
            "id": r.id,
            "sign_id": r.sign_id,
            "sign_word": signs[r.sign_id].english_word if r.sign_id in signs else "Unknown",
            "category": signs[r.sign_id].category if r.sign_id in signs else "general",
            "mode": r.mode,
            "status": r.status,
            "duration_seconds": r.duration_seconds,
            "created_at": r.created_at,
            "completed_at": r.completed_at,
        }
        for r in rows
    ]


@router.get("/sessions/{session_id}")
def get_practice_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.get(ISLPracticeSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Practice session not found")
    attempts = db.scalars(
        select(ISLPracticeAttempt)
        .where(ISLPracticeAttempt.session_id == session.id)
        .order_by(desc(ISLPracticeAttempt.created_at))
    ).all()
    return {
        "id": session.id,
        "sign_id": session.sign_id,
        "mode": session.mode,
        "status": session.status,
        "duration_seconds": session.duration_seconds,
        "created_at": session.created_at,
        "attempts": [
            {
                "id": a.id,
                "hands_detected": a.hands_detected,
                "landmark_confidence": a.landmark_confidence,
                "is_successful": a.is_successful,
                "created_at": a.created_at,
            }
            for a in attempts
        ],
    }


@router.post("/sessions/{session_id}/attempts")
def submit_practice_attempt(
    session_id: str,
    payload: AttemptCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.get(ISLPracticeSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Practice session not found")
    sign = db.get(ISLSignAnimation, session.sign_id)
    if not sign:
        raise HTTPException(status_code=404, detail="ISL sign not found")

    requires_two = bool(sign.left_hand_config and sign.left_hand_config.lower() not in ("none", "relaxed", ""))
    feedback_items, is_successful = evaluate_practice_landmarks(
        hands_detected=payload.hands_detected,
        landmark_confidence=payload.landmark_confidence,
        requires_two_hands=requires_two,
        movement_type=sign.movement_type,
        sequence_frames=payload.sequence_frames,
        landmarks_normalized=payload.landmarks_normalized,
    )

    attempt = ISLPracticeAttempt(
        session_id=session.id,
        user_id=current_user.id,
        sign_id=sign.id,
        hands_detected=payload.hands_detected,
        landmark_confidence=payload.landmark_confidence,
        is_successful=is_successful,
    )
    db.add(attempt)
    db.flush()

    for item in feedback_items:
        db.add(
            ISLPracticeFeedback(
                attempt_id=attempt.id,
                category=item.category,
                message=item.message,
                severity=item.severity,
                confidence=item.confidence,
                reference_property=item.reference_property,
                suggested_correction=item.suggested_correction,
            )
        )

    session.duration_seconds += payload.duration_seconds
    if is_successful:
        session.status = "completed"
        session.completed_at = datetime.now(timezone.utc)
        existing_badge = db.scalar(
            select(ISLPracticeAchievement).where(
                ISLPracticeAchievement.user_id == current_user.id,
                ISLPracticeAchievement.badge_key == "first_practice",
            )
        )
        if not existing_badge:
            db.add(
                ISLPracticeAchievement(
                    user_id=current_user.id,
                    badge_key="first_practice",
                    title="First ISL Practice",
                    description="Completed your first webcam-tracked ISL practice attempt.",
                )
            )

    db.commit()
    return {
        "attempt_id": attempt.id,
        "is_successful": is_successful,
        "feedback": [
            {
                "category": f.category,
                "message": f.message,
                "severity": f.severity,
                "confidence": f.confidence,
                "reference_property": f.reference_property,
                "suggested_correction": f.suggested_correction,
            }
            for f in feedback_items
        ],
    }


@router.post("/feedback")
def evaluate_feedback_preview(
    payload: FeedbackEvaluateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_isl_avatar_seed(db)
    sign = db.get(ISLSignAnimation, payload.sign_id)
    if not sign:
        raise HTTPException(status_code=404, detail="ISL sign not found")
    requires_two = bool(sign.left_hand_config and sign.left_hand_config.lower() not in ("none", "relaxed", ""))
    items, is_successful = evaluate_practice_landmarks(
        hands_detected=payload.hands_detected,
        landmark_confidence=payload.landmark_confidence,
        requires_two_hands=requires_two,
        movement_type=sign.movement_type,
        sequence_frames=payload.sequence_frames,
        landmarks_normalized=payload.landmarks_normalized,
    )
    return {
        "is_successful": is_successful,
        "feedback": [
            {
                "category": f.category,
                "message": f.message,
                "severity": f.severity,
                "confidence": f.confidence,
                "reference_property": f.reference_property,
                "suggested_correction": f.suggested_correction,
            }
            for f in items
        ],
    }


@router.get("/progress")
def get_practice_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = db.scalars(
        select(ISLPracticeSession).where(ISLPracticeSession.user_id == current_user.id)
    ).all()
    attempts = db.scalars(
        select(ISLPracticeAttempt).where(ISLPracticeAttempt.user_id == current_user.id)
    ).all()
    total_duration = sum(s.duration_seconds for s in sessions)
    unique_signs = len({s.sign_id for s in sessions})
    successful_attempts = sum(1 for a in attempts if a.is_successful)
    return {
        "total_sessions": len(sessions),
        "completed_sessions": sum(1 for s in sessions if s.status == "completed"),
        "total_attempts": len(attempts),
        "successful_attempts": successful_attempts,
        "unique_signs_practiced": unique_signs,
        "total_duration_seconds": total_duration,
    }


@router.get("/recommendations")
def get_practice_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_isl_avatar_seed(db)
    practiced_ids = set(
        db.scalars(select(ISLPracticeSession.sign_id).where(ISLPracticeSession.user_id == current_user.id)).all()
    )
    signs = db.scalars(select(ISLSignAnimation).limit(12)).all()
    recs = []
    for s in signs:
        reason = "Not yet practiced" if s.id not in practiced_ids else "Recommended for spaced repetition"
        recs.append(
            {
                "sign_id": s.id,
                "english_word": s.english_word,
                "hindi_word": s.hindi_word,
                "category": s.category,
                "movement_type": s.movement_type,
                "reason": reason,
            }
        )
    return recs[:6]


@router.get("/achievements")
def get_practice_achievements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(ISLPracticeAchievement)
        .where(ISLPracticeAchievement.user_id == current_user.id)
        .order_by(desc(ISLPracticeAchievement.earned_at))
    ).all()
    return [
        {
            "id": r.id,
            "badge_key": r.badge_key,
            "title": r.title,
            "description": r.description,
            "earned_at": r.earned_at,
        }
        for r in rows
    ]


@router.post("/goals")
def upsert_practice_goal(
    payload: GoalUpsertRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goal = db.scalar(select(ISLPracticeGoal).where(ISLPracticeGoal.user_id == current_user.id))
    if not goal:
        goal = ISLPracticeGoal(user_id=current_user.id)
        db.add(goal)
    goal.daily_target_minutes = payload.daily_target_minutes
    goal.daily_target_signs = payload.daily_target_signs
    goal.learning_level = payload.learning_level
    db.commit()
    db.refresh(goal)
    return {
        "daily_target_minutes": goal.daily_target_minutes,
        "daily_target_signs": goal.daily_target_signs,
        "learning_level": goal.learning_level,
    }


@router.get("/preferences")
def get_practice_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.scalar(select(ISLPracticePreference).where(ISLPracticePreference.user_id == current_user.id))
    if not pref:
        pref = ISLPracticePreference(user_id=current_user.id)
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return {
        "show_landmark_overlay": pref.show_landmark_overlay,
        "enable_gamification": pref.enable_gamification,
        "playback_speed": pref.playback_speed,
        "preferred_mode": pref.preferred_mode,
    }


@router.patch("/preferences")
def patch_practice_preferences(
    payload: PreferencesPatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.scalar(select(ISLPracticePreference).where(ISLPracticePreference.user_id == current_user.id))
    if not pref:
        pref = ISLPracticePreference(user_id=current_user.id)
        db.add(pref)
    if payload.show_landmark_overlay is not None:
        pref.show_landmark_overlay = payload.show_landmark_overlay
    if payload.enable_gamification is not None:
        pref.enable_gamification = payload.enable_gamification
    if payload.playback_speed is not None:
        pref.playback_speed = payload.playback_speed
    if payload.preferred_mode is not None:
        pref.preferred_mode = payload.preferred_mode
    db.commit()
    db.refresh(pref)
    return {
        "show_landmark_overlay": pref.show_landmark_overlay,
        "enable_gamification": pref.enable_gamification,
        "playback_speed": pref.playback_speed,
        "preferred_mode": pref.preferred_mode,
    }


@router.delete("/sessions/{session_id}", response_model=MessageResponse)
def delete_practice_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.get(ISLPracticeSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Practice session not found")
    db.delete(session)
    db.commit()
    return MessageResponse(message="Practice session deleted.")
