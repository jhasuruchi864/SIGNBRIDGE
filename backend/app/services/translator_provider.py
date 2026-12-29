from __future__ import annotations

import httpx
from fastapi import HTTPException, status

from app.core.config import get_settings

LANGUAGE_REGISTRY = [
    {"code": "en", "name": "English", "bcp47": "en-IN", "stt_supported": True, "tts_supported": True},
    {"code": "hi", "name": "Hindi", "bcp47": "hi-IN", "stt_supported": True, "tts_supported": True},
    {"code": "bn", "name": "Bengali", "bcp47": "bn-IN", "stt_supported": True, "tts_supported": True},
    {"code": "ta", "name": "Tamil", "bcp47": "ta-IN", "stt_supported": True, "tts_supported": True},
    {"code": "te", "name": "Telugu", "bcp47": "te-IN", "stt_supported": True, "tts_supported": True},
    {"code": "mr", "name": "Marathi", "bcp47": "mr-IN", "stt_supported": True, "tts_supported": True},
    {"code": "gu", "name": "Gujarati", "bcp47": "gu-IN", "stt_supported": True, "tts_supported": True},
    {"code": "kn", "name": "Kannada", "bcp47": "kn-IN", "stt_supported": True, "tts_supported": True},
    {"code": "ml", "name": "Malayalam", "bcp47": "ml-IN", "stt_supported": True, "tts_supported": True},
    {"code": "pa", "name": "Punjabi", "bcp47": "pa-IN", "stt_supported": False, "tts_supported": True},
    {"code": "ur", "name": "Urdu", "bcp47": "ur-IN", "stt_supported": False, "tts_supported": True},
    {"code": "es", "name": "Spanish", "bcp47": "es-ES", "stt_supported": True, "tts_supported": True},
    {"code": "fr", "name": "French", "bcp47": "fr-FR", "stt_supported": True, "tts_supported": True},
    {"code": "de", "name": "German", "bcp47": "de-DE", "stt_supported": True, "tts_supported": True},
    {"code": "ja", "name": "Japanese", "bcp47": "ja-JP", "stt_supported": True, "tts_supported": True},
]


def translate_with_provider(
    *,
    text: str,
    source_language: str,
    target_language: str,
) -> tuple[str, str]:
    """Call configured external translation provider; never fabricate translations."""
    settings = get_settings()
    if not settings.TRANSLATION_PROVIDER or not settings.TRANSLATION_API_URL:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "No external translation provider is configured. Set "
                "TRANSLATION_PROVIDER and TRANSLATION_API_URL in backend/.env."
            ),
        )

    headers = {"Content-Type": "application/json"}
    if settings.TRANSLATION_API_KEY:
        headers["Authorization"] = f"Bearer {settings.TRANSLATION_API_KEY}"

    try:
        resp = httpx.post(
            settings.TRANSLATION_API_URL,
            json={
                "q": text,
                "source": source_language,
                "target": target_language,
            },
            headers=headers,
            timeout=10.0,
        )
        resp.raise_for_status()
        data = resp.json()
        translated = data.get("translatedText") or data.get("translated_text")
        if not translated:
            raise ValueError("Provider response missing translatedText.")
        return str(translated), settings.TRANSLATION_PROVIDER
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Translation provider error: {exc}",
        ) from exc
