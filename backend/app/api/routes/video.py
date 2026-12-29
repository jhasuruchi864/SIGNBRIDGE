from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.config import get_settings
from app.core.database import SessionLocal, get_db
from app.core.security import decode_access_token, generate_opaque_token, hash_token
from app.models.auth import Profile, Role, User, UserRole
from app.models.video import (
    InterpreterRequest,
    VideoCallSession,
    VideoMeeting,
    VideoMeetingInvitation,
    VideoMeetingParticipant,
)
from app.schemas.auth import MessageResponse
from app.schemas.video import (
    InterpreterRequestCreate,
    JoinMeetingRequest,
    MeetingCreateRequest,
    MeetingResponse,
    MeetingUpdateRequest,
)
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["Live Video Communication"])


def _serialize_meeting(m: VideoMeeting) -> MeetingResponse:
    return MeetingResponse(
        id=m.id,
        host_id=m.host_id,
        title=m.title,
        description=m.description,
        communication_mode=m.communication_mode,
        status=m.status,
        is_locked=m.is_locked,
        scheduled_start=m.scheduled_start,
        created_at=m.created_at,
    )


@router.get("/video-meetings/ice-config")
def get_ice_config(_: User = Depends(get_current_user)) -> dict:
    """Return configured STUN/TURN servers without exposing hardcoded secrets."""
    s = get_settings()
    ice_servers: list[dict] = [{"urls": s.WEBRTC_STUN_URL}]
    if s.WEBRTC_TURN_URL:
        turn: dict = {"urls": s.WEBRTC_TURN_URL}
        if s.WEBRTC_TURN_USER:
            turn["username"] = s.WEBRTC_TURN_USER
        if s.WEBRTC_TURN_CREDENTIAL:
            turn["credential"] = s.WEBRTC_TURN_CREDENTIAL
        ice_servers.append(turn)
    return {"iceServers": ice_servers}


@router.post("/video-meetings", response_model=MeetingResponse, status_code=status.HTTP_201_CREATED)
def create_meeting(
    payload: MeetingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MeetingResponse:
    m = VideoMeeting(
        host_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        communication_mode=payload.communication_mode,
        status="Scheduled" if payload.scheduled_start else "Active",
        scheduled_start=payload.scheduled_start,
    )
    db.add(m)
    db.flush()
    db.add(
        VideoMeetingParticipant(
            meeting_id=m.id, user_id=current_user.id, role="host"
        )
    )
    db.commit()
    db.refresh(m)
    return _serialize_meeting(m)


@router.get("/video-meetings", response_model=list[MeetingResponse])
def list_meetings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MeetingResponse]:
    my_ids = list(
        db.scalars(
            select(VideoMeetingParticipant.meeting_id).where(
                VideoMeetingParticipant.user_id == current_user.id
            )
        ).all()
    )
    if not my_ids:
        return []
    rows = list(
        db.scalars(
            select(VideoMeeting)
            .where(VideoMeeting.id.in_(my_ids))
            .order_by(desc(VideoMeeting.created_at))
        ).all()
    )
    return [_serialize_meeting(m) for m in rows]


@router.get("/video-meetings/{meeting_id}", response_model=MeetingResponse)
def get_meeting(
    meeting_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MeetingResponse:
    m = db.scalars(select(VideoMeeting).where(VideoMeeting.id == meeting_id)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    part = db.scalars(
        select(VideoMeetingParticipant).where(
            VideoMeetingParticipant.meeting_id == meeting_id,
            VideoMeetingParticipant.user_id == current_user.id,
        )
    ).first()
    if not part:
        raise HTTPException(status_code=403, detail="Not a participant of this meeting.")
    return _serialize_meeting(m)


@router.patch("/video-meetings/{meeting_id}", response_model=MeetingResponse)
def update_meeting(
    meeting_id: str,
    payload: MeetingUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MeetingResponse:
    m = db.scalars(select(VideoMeeting).where(VideoMeeting.id == meeting_id)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    if m.host_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the host can update this meeting.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(m, k, v)
    db.commit()
    db.refresh(m)
    return _serialize_meeting(m)


@router.delete("/video-meetings/{meeting_id}", response_model=MessageResponse)
def delete_meeting(
    meeting_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    m = db.scalars(select(VideoMeeting).where(VideoMeeting.id == meeting_id)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    if m.host_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the host can cancel this meeting.")
    m.status = "Cancelled"
    db.commit()
    return MessageResponse(message="Meeting cancelled.")


@router.post("/video-meetings/{meeting_id}/invitations")
def create_invitation(
    meeting_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    m = db.scalars(select(VideoMeeting).where(VideoMeeting.id == meeting_id)).first()
    if not m or m.host_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the host can create invitations.")
    raw_token = generate_opaque_token()
    expires_at = datetime.now(timezone.utc) + timedelta(hours=24)
    db.add(
        VideoMeetingInvitation(
            meeting_id=m.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
    )
    db.commit()
    return {"invitation_token": raw_token, "expires_at": expires_at}


@router.post("/video-meetings/{meeting_id}/join", response_model=MeetingResponse)
def join_meeting(
    meeting_id: str,
    payload: JoinMeetingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MeetingResponse:
    m = db.scalars(select(VideoMeeting).where(VideoMeeting.id == meeting_id)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found.")
    if m.status in ("Cancelled", "Expired"):
        raise HTTPException(status_code=400, detail=f"Meeting is {m.status}.")

    existing = db.scalars(
        select(VideoMeetingParticipant).where(
            VideoMeetingParticipant.meeting_id == meeting_id,
            VideoMeetingParticipant.user_id == current_user.id,
        )
    ).first()
    if not existing:
        if m.is_locked:
            raise HTTPException(status_code=403, detail="Meeting is locked by host.")
        if not payload.invitation_token:
            raise HTTPException(status_code=403, detail="Valid invitation token required.")
        inv = db.scalars(
            select(VideoMeetingInvitation).where(
                VideoMeetingInvitation.meeting_id == meeting_id,
                VideoMeetingInvitation.token_hash == hash_token(payload.invitation_token),
                VideoMeetingInvitation.revoked.is_(False),
            )
        ).first()
        if not inv:
            raise HTTPException(status_code=403, detail="Invalid invitation token.")
        exp = inv.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            raise HTTPException(status_code=403, detail="Invitation token expired.")
        db.add(
            VideoMeetingParticipant(
                meeting_id=meeting_id, user_id=current_user.id, role="participant"
            )
        )
        db.commit()

    return _serialize_meeting(m)


@router.post("/video-meetings/{meeting_id}/leave", response_model=MessageResponse)
def leave_meeting(
    meeting_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    db.add(
        VideoCallSession(
            meeting_id=meeting_id,
            user_id=current_user.id,
            duration_seconds=0,
            status="Completed",
        )
    )
    db.commit()
    return MessageResponse(message="Left meeting.")


@router.get("/video-meetings/{meeting_id}/participants")
def list_participants(
    meeting_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    part = db.scalars(
        select(VideoMeetingParticipant).where(
            VideoMeetingParticipant.meeting_id == meeting_id,
            VideoMeetingParticipant.user_id == current_user.id,
        )
    ).first()
    if not part:
        raise HTTPException(status_code=403, detail="Not authorized.")
    rows = list(
        db.scalars(
            select(VideoMeetingParticipant).where(
                VideoMeetingParticipant.meeting_id == meeting_id
            )
        ).all()
    )
    names = {p.user_id: p.full_name for p in db.scalars(select(Profile)).all()}
    return [
        {
            "user_id": r.user_id,
            "name": names.get(r.user_id, "Participant"),
            "role": r.role,
            "joined_at": r.joined_at,
        }
        for r in rows
    ]


@router.post("/video-meetings/{meeting_id}/interpreter-requests", status_code=status.HTTP_201_CREATED)
def request_interpreter(
    meeting_id: str,
    payload: InterpreterRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    req = InterpreterRequest(
        meeting_id=meeting_id,
        requested_by=current_user.id,
        interpreter_id=payload.interpreter_id,
        sign_language=payload.sign_language,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return {
        "id": req.id,
        "meeting_id": req.meeting_id,
        "sign_language": req.sign_language,
        "status": req.status,
    }


@router.get("/interpreters/available")
def get_available_interpreters(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Return only verified Teacher/Interpreter accounts; never fabricate availability."""
    role = db.scalars(select(Role).where(Role.name == "Teacher")).first()
    if not role:
        return []
    user_ids = list(
        db.scalars(select(UserRole.user_id).where(UserRole.role_id == role.id)).all()
    )
    if not user_ids:
        return []
    profiles = list(
        db.scalars(select(Profile).where(Profile.user_id.in_(user_ids))).all()
    )
    return [
        {
            "user_id": p.user_id,
            "name": p.full_name,
            "preferred_language": p.preferred_language,
        }
        for p in profiles
    ]


@router.get("/video-call-history")
def get_call_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = list(
        db.scalars(
            select(VideoCallSession)
            .where(VideoCallSession.user_id == current_user.id)
            .order_by(desc(VideoCallSession.ended_at))
            .limit(20)
        ).all()
    )
    meetings = {m.id: m for m in db.scalars(select(VideoMeeting)).all()}
    return [
        {
            "id": r.id,
            "meeting_id": r.meeting_id,
            "meeting_title": meetings[r.meeting_id].title if r.meeting_id in meetings else "Video Call",
            "status": r.status,
            "duration_seconds": r.duration_seconds,
            "ended_at": r.ended_at,
        }
        for r in rows
    ]


@router.websocket("/ws/video/{meeting_id}")
async def video_signaling_ws(websocket: WebSocket, meeting_id: str) -> None:
    token = websocket.cookies.get("access_token")
    if not token:
        await websocket.close(code=1008)
        return
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
    except Exception:
        await websocket.close(code=1008)
        return

    db = SessionLocal()
    try:
        part = db.scalars(
            select(VideoMeetingParticipant).where(
                VideoMeetingParticipant.meeting_id == meeting_id,
                VideoMeetingParticipant.user_id == user_id,
            )
        ).first()
        if not part:
            await websocket.close(code=1008)
            return
    finally:
        db.close()

    room_key = f"video:{meeting_id}"
    await ws_manager.connect(room_key, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            await ws_manager.broadcast(
                room_key,
                {"sender_id": user_id, **data},
            )
    except WebSocketDisconnect:
        ws_manager.disconnect(room_key, websocket)
