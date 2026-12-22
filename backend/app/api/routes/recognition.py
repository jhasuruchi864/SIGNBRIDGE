import sys
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.recognition import RecognitionSession
from app.schemas.auth import MessageResponse
from app.schemas.recognition import (
    CreateRecognitionSessionRequest,
    PredictRequest,
    PredictResponse,
    RecognitionModelsResponse,
    RecognitionSessionResponse,
)

# Ensure repo root is importable for ml.isl_recognition
REPO_ROOT = Path(__file__).resolve().parents[4]
if str(REPO_ROOT) not in sys.path:
    sys.path.append(str(REPO_ROOT))

router = APIRouter(prefix="/sign-recognition", tags=["AI Sign Recognition"])


def _get_ml_models() -> list[dict]:
    try:
        from ml.isl_recognition.inference import list_available_models

        return list_available_models()
    except Exception:
        return []


@router.get("/models", response_model=RecognitionModelsResponse)
def get_models(
    _: User = Depends(get_current_user),
) -> RecognitionModelsResponse:
    """List trained ISL recognition models available on disk."""
    models = _get_ml_models()
    return RecognitionModelsResponse(available=len(models) > 0, models=models)


@router.post("/predict", response_model=PredictResponse)
def predict_sign(
    payload: PredictRequest,
    _: User = Depends(get_current_user),
) -> PredictResponse:
    """Run landmark-based ISL inference; returns model_unavailable if no trained model exists."""
    try:
        from ml.isl_recognition.inference import predict_from_landmarks

        result = predict_from_landmarks(
            landmarks=payload.landmarks,
            threshold=payload.threshold,
        )
        return PredictResponse(**result)
    except Exception:
        return PredictResponse(
            status="model_unavailable",
            predicted_sign=None,
            confidence=0.0,
            model_version=None,
            message="No trained ISL recognition model is currently loaded.",
        )


@router.post(
    "/sessions",
    response_model=RecognitionSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def save_recognition_session(
    payload: CreateRecognitionSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecognitionSessionResponse:
    """Explicitly save recognized text and session metadata for the authenticated user."""
    record = RecognitionSession(
        user_id=current_user.id,
        mode=payload.mode,
        recognized_text=payload.recognized_text.strip(),
        duration=payload.duration,
        model_version=payload.model_version,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return RecognitionSessionResponse(
        id=record.id,
        mode=record.mode,
        recognized_text=record.recognized_text,
        duration=record.duration,
        model_version=record.model_version,
        created_at=record.created_at,
    )


@router.get("/history", response_model=list[RecognitionSessionResponse])
def list_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RecognitionSessionResponse]:
    rows = list(
        db.scalars(
            select(RecognitionSession)
            .where(RecognitionSession.user_id == current_user.id)
            .order_by(desc(RecognitionSession.created_at))
            .limit(20)
        ).all()
    )
    return [
        RecognitionSessionResponse(
            id=r.id,
            mode=r.mode,
            recognized_text=r.recognized_text,
            duration=r.duration,
            model_version=r.model_version,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.get("/history/{session_id}", response_model=RecognitionSessionResponse)
def get_history_item(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecognitionSessionResponse:
    r = db.scalars(
        select(RecognitionSession).where(
            RecognitionSession.id == session_id,
            RecognitionSession.user_id == current_user.id,
        )
    ).first()
    if not r:
        raise HTTPException(status_code=404, detail="Recognition session not found.")
    return RecognitionSessionResponse(
        id=r.id,
        mode=r.mode,
        recognized_text=r.recognized_text,
        duration=r.duration,
        model_version=r.model_version,
        created_at=r.created_at,
    )


@router.delete("/history/{session_id}", response_model=MessageResponse)
def delete_history_item(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    r = db.scalars(
        select(RecognitionSession).where(
            RecognitionSession.id == session_id,
            RecognitionSession.user_id == current_user.id,
        )
    ).first()
    if not r:
        raise HTTPException(status_code=404, detail="Recognition session not found.")
    db.delete(r)
    db.commit()
    return MessageResponse(message="Recognition session deleted.")


@router.delete("/history", response_model=MessageResponse)
def clear_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    db.execute(
        delete(RecognitionSession).where(
            RecognitionSession.user_id == current_user.id
        )
    )
    db.commit()
    return MessageResponse(message="All recognition history cleared.")
