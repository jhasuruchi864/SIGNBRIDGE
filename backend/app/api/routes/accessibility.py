from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import AccessibilitySetting, User
from app.schemas.accessibility import AccessibilitySettingsPayload

router = APIRouter(prefix="/users", tags=["Accessibility"])


def _serialize_settings(user: User) -> AccessibilitySettingsPayload:
    record = user.accessibility_settings
    prefs = dict(record.preferences) if record and record.preferences else {}
    if record:
        prefs.setdefault("captions_enabled", record.captions_enabled)
        if record.high_contrast and "contrast_mode" not in prefs:
            prefs["contrast_mode"] = "high"
    if user.profile and "preferred_communication_methods" not in prefs:
        prefs["preferred_communication_methods"] = (
            user.profile.preferred_communication_methods
        )
    return AccessibilitySettingsPayload(**prefs)


@router.get("/accessibility-settings", response_model=AccessibilitySettingsPayload)
def get_accessibility_settings(
    current_user: User = Depends(get_current_user),
) -> AccessibilitySettingsPayload:
    """Return the authenticated user's accessibility settings."""
    return _serialize_settings(current_user)


@router.put("/accessibility-settings", response_model=AccessibilitySettingsPayload)
def update_accessibility_settings(
    payload: AccessibilitySettingsPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AccessibilitySettingsPayload:
    """Persist the authenticated user's accessibility settings."""
    if current_user.accessibility_settings is None:
        current_user.accessibility_settings = AccessibilitySetting(
            user_id=current_user.id
        )

    record = current_user.accessibility_settings
    record.high_contrast = payload.contrast_mode in ("high", "enhanced")
    record.captions_enabled = payload.captions_enabled
    record.preferences = payload.model_dump()

    if current_user.profile is not None:
        current_user.profile.preferred_communication_methods = (
            payload.preferred_communication_methods
        )

    db.commit()
    db.refresh(record)
    return _serialize_settings(current_user)
