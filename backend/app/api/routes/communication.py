from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, desc, func, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.auth import User
from app.models.communication import CommunicationSession
from app.schemas.auth import MessageResponse
from app.schemas.communication import (
    CommunicationSessionResponse,
    CommunicationSessionsListResponse,
    CreateSessionRequest,
)

router = APIRouter(prefix="/communication", tags=["Communication"])


def _serialize(row: CommunicationSession) -> CommunicationSessionResponse:
    return CommunicationSessionResponse(
        id=row.id,
        session_type=row.session_type,
        language=row.language,
        transcript=row.transcript,
        duration=row.duration,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


@router.post(
    "/sessions",
    response_model=CommunicationSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    payload: CreateSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CommunicationSessionResponse:
    """Explicitly save a communication transcript for the authenticated user."""
    record = CommunicationSession(
        user_id=current_user.id,
        session_type=payload.session_type,
        language=payload.language,
        transcript=payload.transcript.strip(),
        duration=payload.duration,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _serialize(record)


@router.get("/sessions", response_model=CommunicationSessionsListResponse)
def list_sessions(
    limit: int = Query(default=10, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CommunicationSessionsListResponse:
    """List saved communication sessions for the authenticated user with pagination."""
    total = (
        db.scalar(
            select(func.count())
            .select_from(CommunicationSession)
            .where(CommunicationSession.user_id == current_user.id)
        )
        or 0
    )
    rows = list(
        db.scalars(
            select(CommunicationSession)
            .where(CommunicationSession.user_id == current_user.id)
            .order_by(desc(CommunicationSession.created_at))
            .limit(limit)
            .offset(offset)
        ).all()
    )
    return CommunicationSessionsListResponse(
        items=[_serialize(r) for r in rows],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/sessions/{session_id}", response_model=CommunicationSessionResponse)
def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CommunicationSessionResponse:
    """Retrieve a single saved communication session owned by the current user."""
    record = db.scalars(
        select(CommunicationSession).where(
            CommunicationSession.id == session_id,
            CommunicationSession.user_id == current_user.id,
        )
    ).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Communication session not found.",
        )
    return _serialize(record)


@router.delete("/sessions/{session_id}", response_model=MessageResponse)
def delete_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Permanently delete a single saved communication session."""
    record = db.scalars(
        select(CommunicationSession).where(
            CommunicationSession.id == session_id,
            CommunicationSession.user_id == current_user.id,
        )
    ).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Communication session not found.",
        )
    db.delete(record)
    db.commit()
    return MessageResponse(message="Session deleted.")


@router.delete("/sessions", response_model=MessageResponse)
def clear_all_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Permanently delete all saved communication sessions for the current user."""
    db.execute(
        delete(CommunicationSession).where(
            CommunicationSession.user_id == current_user.id
        )
    )
    db.commit()
    return MessageResponse(message="All communication sessions cleared.")
