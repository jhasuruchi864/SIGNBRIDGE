from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.isl_avatar import (
    ISLAvatarFavorite,
    ISLAvatarHistory,
    ISLAvatarPracticeSession,
    ISLAvatarPreference,
    ISLSignAnimation,
)
from app.schemas.auth import MessageResponse
from app.services.isl_avatar_seed import ensure_isl_avatar_seed

router = APIRouter(prefix="/isl-avatar", tags=["3D ISL Avatar Studio"])


class FavoriteRequest(BaseModel):
    sign_id: str


class PracticeRequest(BaseModel):
    sign_id: str
    duration_seconds: int = 0


class PreferencesPatch(BaseModel):
    background_theme: str | None = None
    avatar_scale: float | None = None
    playback_speed: float | None = None
    camera_preset: str | None = None


def _serialize_sign(s: ISLSignAnimation, fav_ids: set[str]) -> dict:
    return {
        "id": s.id,
        "slug": s.slug,
        "english_word": s.english_word,
        "hindi_word": s.hindi_word,
        "category": s.category,
        "isl_meaning": s.isl_meaning,
        "description": s.description,
        "left_hand_config": s.left_hand_config,
        "right_hand_config": s.right_hand_config,
        "movement_type": s.movement_type,
        "facial_expression": s.facial_expression,
        "dataset_source": s.dataset_source,
        "licence": s.licence,
        "verification_status": s.verification_status,
        "animation_keyframes": s.animation_keyframes,
        "is_favorite": s.id in fav_ids,
    }


@router.get("/signs")
def list_signs(
    category: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    ensure_isl_avatar_seed(db)
    stmt = select(ISLSignAnimation).where(
        ISLSignAnimation.verification_status == "verified"
    )
    if category:
        stmt = stmt.where(ISLSignAnimation.category == category)
    rows = list(db.scalars(stmt.order_by(ISLSignAnimation.english_word)).all())
    fav_ids = set(
        db.scalars(
            select(ISLAvatarFavorite.sign_id).where(
                ISLAvatarFavorite.user_id == current_user.id
            )
        ).all()
    )
    return [_serialize_sign(s, fav_ids) for s in rows]


@router.get("/search")
def search_signs(
    q: str = Query(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    ensure_isl_avatar_seed(db)
    pattern = f"%{q}%"
    rows = list(
        db.scalars(
            select(ISLSignAnimation).where(
                ISLSignAnimation.verification_status == "verified",
                or_(
                    ISLSignAnimation.english_word.ilike(pattern),
                    ISLSignAnimation.hindi_word.ilike(pattern),
                    ISLSignAnimation.category.ilike(pattern),
                ),
            )
        ).all()
    )
    fav_ids = set(
        db.scalars(
            select(ISLAvatarFavorite.sign_id).where(
                ISLAvatarFavorite.user_id == current_user.id
            )
        ).all()
    )
    return [_serialize_sign(s, fav_ids) for s in rows]


@router.get("/categories")
def get_categories(_: User = Depends(get_current_user)) -> list[str]:
    return [
        "Alphabet",
        "Numbers",
        "Greetings",
        "Family",
        "Education",
        "Workplace",
        "Healthcare",
        "Food",
        "Travel",
        "Emotions",
        "Daily activities",
        "Emergency communication",
    ]


@router.get("/signs/{sign_id}")
def get_sign(
    sign_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    ensure_isl_avatar_seed(db)
    s = db.scalars(
        select(ISLSignAnimation).where(ISLSignAnimation.id == sign_id)
    ).first()
    if not s:
        raise HTTPException(status_code=404, detail="Sign not found.")
    db.add(ISLAvatarHistory(user_id=current_user.id, sign_id=s.id))
    db.commit()
    fav_ids = set(
        db.scalars(
            select(ISLAvatarFavorite.sign_id).where(
                ISLAvatarFavorite.user_id == current_user.id
            )
        ).all()
    )
    return _serialize_sign(s, fav_ids)


@router.get("/signs/{sign_id}/animation")
def get_sign_animation(
    sign_id: str,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    s = db.scalars(
        select(ISLSignAnimation).where(ISLSignAnimation.id == sign_id)
    ).first()
    if not s:
        raise HTTPException(status_code=404, detail="Sign not found.")
    return {
        "sign_id": s.id,
        "verification_status": s.verification_status,
        "keyframes": s.animation_keyframes,
    }


@router.get("/favorites")
def list_favorites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    fav_ids = list(
        db.scalars(
            select(ISLAvatarFavorite.sign_id).where(
                ISLAvatarFavorite.user_id == current_user.id
            )
        ).all()
    )
    if not fav_ids:
        return []
    rows = list(
        db.scalars(
            select(ISLSignAnimation).where(ISLSignAnimation.id.in_(fav_ids))
        ).all()
    )
    return [_serialize_sign(s, set(fav_ids)) for s in rows]


@router.post("/favorites", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def add_favorite(
    payload: FavoriteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(ISLAvatarFavorite).where(
            ISLAvatarFavorite.user_id == current_user.id,
            ISLAvatarFavorite.sign_id == payload.sign_id,
        )
    ).first()
    if not existing:
        db.add(ISLAvatarFavorite(user_id=current_user.id, sign_id=payload.sign_id))
        db.commit()
    return MessageResponse(message="Added to favorites.")


@router.delete("/favorites/{sign_id}", response_model=MessageResponse)
def remove_favorite(
    sign_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalars(
        select(ISLAvatarFavorite).where(
            ISLAvatarFavorite.user_id == current_user.id,
            ISLAvatarFavorite.sign_id == sign_id,
        )
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
    return MessageResponse(message="Removed from favorites.")


@router.get("/history")
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = list(
        db.scalars(
            select(ISLAvatarHistory)
            .where(ISLAvatarHistory.user_id == current_user.id)
            .order_by(desc(ISLAvatarHistory.viewed_at))
            .limit(20)
        ).all()
    )
    signs = {s.id: s for s in db.scalars(select(ISLSignAnimation)).all()}
    return [
        {
            "id": r.id,
            "sign_id": r.sign_id,
            "english_word": signs[r.sign_id].english_word if r.sign_id in signs else "Sign",
            "viewed_at": r.viewed_at,
        }
        for r in rows
    ]


@router.post("/practice", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def log_practice(
    payload: PracticeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    db.add(
        ISLAvatarPracticeSession(
            user_id=current_user.id,
            sign_id=payload.sign_id,
            duration_seconds=payload.duration_seconds,
        )
    )
    db.commit()
    return MessageResponse(message="Practice session recorded.")


@router.get("/preferences")
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    pref = db.scalars(
        select(ISLAvatarPreference).where(
            ISLAvatarPreference.user_id == current_user.id
        )
    ).first()
    if not pref:
        return {
            "background_theme": "lavender",
            "avatar_scale": 1.0,
            "playback_speed": 1.0,
            "camera_preset": "front",
        }
    return {
        "background_theme": pref.background_theme,
        "avatar_scale": pref.avatar_scale,
        "playback_speed": pref.playback_speed,
        "camera_preset": pref.camera_preset,
    }


@router.patch("/preferences")
def update_preferences(
    payload: PreferencesPatch,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    pref = db.scalars(
        select(ISLAvatarPreference).where(
            ISLAvatarPreference.user_id == current_user.id
        )
    ).first()
    if not pref:
        pref = ISLAvatarPreference(user_id=current_user.id)
        db.add(pref)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(pref, k, v)
    db.commit()
    return {
        "background_theme": pref.background_theme,
        "avatar_scale": pref.avatar_scale,
        "playback_speed": pref.playback_speed,
        "camera_preset": pref.camera_preset,
    }
