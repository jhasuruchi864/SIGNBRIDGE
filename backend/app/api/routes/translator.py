from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import rate_limit_dependency
from app.models.auth import User
from app.models.translator import (
    SavedPhrase,
    SavedTranslation,
    TranslationHistory,
    TranslationPreference,
)
from app.schemas.auth import MessageResponse
from app.schemas.translator import (
    FavoriteCreateRequest,
    HistoryItemResponse,
    PhraseCreateRequest,
    TranslateTextRequest,
    TranslateTextResponse,
    TranslationPreferencesSchema,
)
from app.services.translator_provider import (
    LANGUAGE_REGISTRY,
    translate_with_provider,
)

router = APIRouter(prefix="/translator", tags=["Multilingual Translator"])


@router.get("/languages")
def get_languages(_: User = Depends(get_current_user)) -> dict:
    s = get_settings()
    provider_configured = bool(s.TRANSLATION_PROVIDER and s.TRANSLATION_API_URL)
    return {
        "provider_configured": provider_configured,
        "provider_name": s.TRANSLATION_PROVIDER,
        "languages": [
            {**lang, "translation_supported": provider_configured}
            for lang in LANGUAGE_REGISTRY
        ],
    }


@router.post(
    "/text",
    response_model=TranslateTextResponse,
    dependencies=[Depends(rate_limit_dependency)],
)
@router.post(
    "/speech",
    response_model=TranslateTextResponse,
    dependencies=[Depends(rate_limit_dependency)],
)
def translate_text(
    payload: TranslateTextRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TranslateTextResponse:
    translated, provider = translate_with_provider(
        text=payload.text.strip(),
        source_language=payload.source_language,
        target_language=payload.target_language,
    )
    if payload.save_to_history:
        db.add(
            TranslationHistory(
                user_id=current_user.id,
                source_language=payload.source_language,
                target_language=payload.target_language,
                source_text=payload.text.strip(),
                translated_text=translated,
                provider=provider,
            )
        )
        db.commit()

    return TranslateTextResponse(
        source_language=payload.source_language,
        target_language=payload.target_language,
        source_text=payload.text.strip(),
        translated_text=translated,
        provider=provider,
    )


@router.get("/history", response_model=list[HistoryItemResponse])
def get_history(
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[HistoryItemResponse]:
    rows = list(
        db.scalars(
            select(TranslationHistory)
            .where(TranslationHistory.user_id == current_user.id)
            .order_by(desc(TranslationHistory.created_at))
            .limit(limit)
            .offset(offset)
        ).all()
    )
    return [
        HistoryItemResponse(
            id=r.id,
            source_language=r.source_language,
            target_language=r.target_language,
            source_text=r.source_text,
            translated_text=r.translated_text,
            provider=r.provider,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.delete("/history/{translation_id}", response_model=MessageResponse)
def delete_history_item(
    translation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    row = db.scalars(
        select(TranslationHistory).where(
            TranslationHistory.id == translation_id,
            TranslationHistory.user_id == current_user.id,
        )
    ).first()
    if not row:
        raise HTTPException(status_code=404, detail="Translation history item not found.")
    db.delete(row)
    db.commit()
    return MessageResponse(message="History item deleted.")


@router.delete("/history", response_model=MessageResponse)
def clear_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    db.execute(
        delete(TranslationHistory).where(TranslationHistory.user_id == current_user.id)
    )
    db.commit()
    return MessageResponse(message="Translation history cleared.")


@router.post("/favorites", status_code=status.HTTP_201_CREATED)
def add_favorite(
    payload: FavoriteCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    fav = SavedTranslation(
        user_id=current_user.id,
        source_language=payload.source_language,
        target_language=payload.target_language,
        source_text=payload.source_text,
        translated_text=payload.translated_text,
    )
    db.add(fav)
    db.commit()
    db.refresh(fav)
    return {
        "id": fav.id,
        "source_language": fav.source_language,
        "target_language": fav.target_language,
        "source_text": fav.source_text,
        "translated_text": fav.translated_text,
    }


@router.get("/favorites")
def list_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = list(
        db.scalars(
            select(SavedTranslation)
            .where(SavedTranslation.user_id == current_user.id)
            .order_by(desc(SavedTranslation.created_at))
        ).all()
    )
    return [
        {
            "id": r.id,
            "source_language": r.source_language,
            "target_language": r.target_language,
            "source_text": r.source_text,
            "translated_text": r.translated_text,
            "created_at": r.created_at,
        }
        for r in rows
    ]


@router.post("/phrases", status_code=status.HTTP_201_CREATED)
def add_phrase(
    payload: PhraseCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    p = SavedPhrase(
        user_id=current_user.id,
        category=payload.category,
        phrase_text=payload.phrase_text,
        language_code=payload.language_code,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return {
        "id": p.id,
        "category": p.category,
        "phrase_text": p.phrase_text,
        "language_code": p.language_code,
    }


@router.get("/phrases")
def list_phrases(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = list(
        db.scalars(
            select(SavedPhrase).where(SavedPhrase.user_id == current_user.id)
        ).all()
    )
    return [
        {
            "id": r.id,
            "category": r.category,
            "phrase_text": r.phrase_text,
            "language_code": r.language_code,
        }
        for r in rows
    ]


@router.get("/preferences", response_model=TranslationPreferencesSchema)
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TranslationPreferencesSchema:
    pref = db.scalars(
        select(TranslationPreference).where(
            TranslationPreference.user_id == current_user.id
        )
    ).first()
    if not pref:
        return TranslationPreferencesSchema()
    return TranslationPreferencesSchema(
        default_source_language=pref.default_source_language,
        default_target_language=pref.default_target_language,
        save_history_by_default=pref.save_history_by_default,
    )


@router.patch("/preferences", response_model=TranslationPreferencesSchema)
def update_preferences(
    payload: TranslationPreferencesSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TranslationPreferencesSchema:
    pref = db.scalars(
        select(TranslationPreference).where(
            TranslationPreference.user_id == current_user.id
        )
    ).first()
    if not pref:
        pref = TranslationPreference(user_id=current_user.id)
        db.add(pref)
    pref.default_source_language = payload.default_source_language
    pref.default_target_language = payload.default_target_language
    pref.save_history_by_default = payload.save_history_by_default
    db.commit()
    return payload
