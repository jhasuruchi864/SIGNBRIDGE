from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.sound_alerts import SoundAlertEvent, SoundAlertPreference, SoundMonitoringSession
from app.schemas.auth import MessageResponse
from app.services.sound_detection import classify_audio_features, get_sound_model_status

router = APIRouter(prefix="/sound-alerts", tags=["Smart Sound & Environment Alerts"])


class PreferencesPatchRequest(BaseModel):
    enabled_categories: list[str] | None = None
    confidence_threshold: float | None = Field(default=None, ge=0.3, le=0.99)
    cooldown_seconds: int | None = Field(default=None, ge=1, le=300)
    enable_in_app_alerts: bool | None = None
    enable_browser_push: bool | None = None
    enable_vibration: bool | None = None
    visual_alert_style: str | None = None
    quiet_hours_enabled: bool | None = None
    quiet_hours_start: str | None = None
    quiet_hours_end: str | None = None
    store_history: bool | None = None


class MonitoringStartRequest(BaseModel):
    device_label: str = "Browser Microphone"


class MonitoringStopRequest(BaseModel):
    duration_seconds: int = Field(default=0, ge=0, le=86400)


class ClassifyRequest(BaseModel):
    rms_energy: float = Field(ge=0.0, le=1.0)
    session_id: str | None = None


@router.get("/model-status")
def read_model_status(current_user: User = Depends(get_current_user)):
    s = get_sound_model_status()
    return {
        "configured": s.configured,
        "provider": s.provider,
        "model_version": s.model_version,
        "supported_categories": s.supported_categories,
        "message": s.message,
    }


@router.get("/preferences")
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.scalar(select(SoundAlertPreference).where(SoundAlertPreference.user_id == current_user.id))
    if not pref:
        pref = SoundAlertPreference(user_id=current_user.id)
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return {
        "enabled_categories": pref.enabled_categories,
        "confidence_threshold": pref.confidence_threshold,
        "cooldown_seconds": pref.cooldown_seconds,
        "enable_in_app_alerts": pref.enable_in_app_alerts,
        "enable_browser_push": pref.enable_browser_push,
        "enable_vibration": pref.enable_vibration,
        "visual_alert_style": pref.visual_alert_style,
        "quiet_hours_enabled": pref.quiet_hours_enabled,
        "quiet_hours_start": pref.quiet_hours_start,
        "quiet_hours_end": pref.quiet_hours_end,
        "store_history": pref.store_history,
    }


@router.patch("/preferences")
def update_preferences(
    payload: PreferencesPatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.scalar(select(SoundAlertPreference).where(SoundAlertPreference.user_id == current_user.id))
    if not pref:
        pref = SoundAlertPreference(user_id=current_user.id)
        db.add(pref)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(pref, field, value)
    db.commit()
    db.refresh(pref)
    return {
        "enabled_categories": pref.enabled_categories,
        "confidence_threshold": pref.confidence_threshold,
        "cooldown_seconds": pref.cooldown_seconds,
        "enable_in_app_alerts": pref.enable_in_app_alerts,
        "enable_browser_push": pref.enable_browser_push,
        "enable_vibration": pref.enable_vibration,
        "visual_alert_style": pref.visual_alert_style,
        "quiet_hours_enabled": pref.quiet_hours_enabled,
        "quiet_hours_start": pref.quiet_hours_start,
        "quiet_hours_end": pref.quiet_hours_end,
        "store_history": pref.store_history,
    }


@router.post("/monitoring/start", status_code=status.HTTP_201_CREATED)
def start_monitoring(
    payload: MonitoringStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = SoundMonitoringSession(
        user_id=current_user.id,
        device_label=payload.device_label[:120],
        status="active",
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {
        "id": session.id,
        "status": session.status,
        "device_label": session.device_label,
        "started_at": session.started_at,
    }


@router.post("/monitoring/{session_id}/stop")
def stop_monitoring(
    session_id: str,
    payload: MonitoringStopRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.get(SoundMonitoringSession, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Monitoring session not found")
    session.status = "stopped"
    session.duration_seconds = payload.duration_seconds
    session.ended_at = datetime.now(timezone.utc)
    db.commit()
    return {"id": session.id, "status": session.status, "duration_seconds": session.duration_seconds}


@router.post("/classify")
def classify_sound(
    payload: ClassifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.scalar(select(SoundAlertPreference).where(SoundAlertPreference.user_id == current_user.id))
    threshold = pref.confidence_threshold if pref else 0.7
    return classify_audio_features(rms_energy=payload.rms_energy, confidence_threshold=threshold)


@router.get("/history")
def list_alert_history(
    category: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stmt = select(SoundAlertEvent).where(SoundAlertEvent.user_id == current_user.id)
    if category and category != "all":
        stmt = stmt.where(SoundAlertEvent.category == category)
    rows = db.scalars(stmt.order_by(desc(SoundAlertEvent.detected_at)).limit(100)).all()
    return [
        {
            "id": r.id,
            "category": r.category,
            "description": r.description,
            "confidence": r.confidence,
            "model_version": r.model_version,
            "status": r.status,
            "detected_at": r.detected_at,
        }
        for r in rows
    ]


@router.delete("/history/{event_id}", response_model=MessageResponse)
def delete_alert_event(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    event = db.get(SoundAlertEvent, event_id)
    if not event or event.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Alert event not found")
    db.delete(event)
    db.commit()
    return MessageResponse(message="Alert event deleted.")


@router.delete("/history", response_model=MessageResponse)
def clear_alert_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.scalars(select(SoundAlertEvent).where(SoundAlertEvent.user_id == current_user.id)).all()
    for r in rows:
        db.delete(r)
    db.commit()
    return MessageResponse(message="Sound alert history cleared.")


@router.get("/summary")
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    events = db.scalars(select(SoundAlertEvent).where(SoundAlertEvent.user_id == current_user.id)).all()
    sessions = db.scalars(select(SoundMonitoringSession).where(SoundMonitoringSession.user_id == current_user.id)).all()
    pref = db.scalar(select(SoundAlertPreference).where(SoundAlertPreference.user_id == current_user.id))
    model_status = get_sound_model_status()
    return {
        "total_events": len(events),
        "total_sessions": len(sessions),
        "enabled_categories": pref.enabled_categories if pref else ["doorbell", "smoke_alarm", "emergency_siren", "baby_crying", "door_knocking"],
        "model_configured": model_status.configured,
        "model_message": model_status.message,
    }
