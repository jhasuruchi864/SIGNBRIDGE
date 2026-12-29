from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass
class SoundModelStatus:
    configured: bool
    provider: str
    model_version: str
    supported_categories: list[str]
    message: str


SUPPORTED_SOUND_CATEGORIES = [
    "doorbell",
    "door_knocking",
    "smoke_alarm",
    "carbon_monoxide_alarm",
    "emergency_siren",
    "baby_crying",
    "dog_barking",
    "glass_breaking",
    "phone_ringing",
    "appliance_timer",
    "alarm_clock",
]


def get_sound_model_status() -> SoundModelStatus:
    """
    Returns honest status of the configured environmental sound classification model.
    Never simulates AI detection when no model/provider is configured.
    """
    provider = os.getenv("SOUND_MODEL_PROVIDER", "").strip()
    model_version = os.getenv("SOUND_MODEL_VERSION", "unconfigured").strip()

    if not provider:
        return SoundModelStatus(
            configured=False,
            provider="none",
            model_version="unconfigured",
            supported_categories=[],
            message=(
                "No environmental sound classification model is configured. "
                "Set SOUND_MODEL_PROVIDER to enable automated sound classification. "
                "This tool does not replace certified life-safety alarms."
            ),
        )

    return SoundModelStatus(
        configured=True,
        provider=provider,
        model_version=model_version,
        supported_categories=SUPPORTED_SOUND_CATEGORIES,
        message=f"Configured with provider '{provider}' ({model_version}).",
    )


def classify_audio_features(
    *,
    rms_energy: float,
    confidence_threshold: float,
) -> dict:
    """
    Evaluates audio features against the configured model.
    If no model is configured, returns an explicit unconfigured status rather than fake predictions.
    """
    status = get_sound_model_status()
    if not status.configured:
        return {
            "configured": False,
            "category": "unconfigured",
            "confidence": 0.0,
            "model_version": status.model_version,
            "status": "unconfigured",
            "message": status.message,
        }

    # If a provider is configured but no inference backend is attached in this environment:
    if rms_energy < 0.01:
        return {
            "configured": True,
            "category": "silence",
            "confidence": 0.0,
            "model_version": status.model_version,
            "status": "uncertain",
            "message": "Audio level too low for reliable classification.",
        }

    return {
        "configured": True,
        "category": "unknown",
        "confidence": 0.0,
        "model_version": status.model_version,
        "status": "uncertain" if 0.0 < confidence_threshold else "unknown",
        "message": "Sound classification requires an active model inference runtime.",
    }
