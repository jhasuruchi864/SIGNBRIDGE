from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import SessionLocal, get_db
from app.core.security import decode_access_token
from app.models.auth import Profile, User
from app.models.community import CommunityBlock
from app.models.dashboard import Notification
from app.models.messaging import (
    Conversation,
    ConversationMember,
    Message,
    MessageReceipt,
    MessageReport,
    NotificationPreference,
)
from app.schemas.auth import MessageResponse as StatusMessageResponse
from app.schemas.messaging import (
    ConversationCreateRequest,
    ConversationResponse,
    MessageCreateRequest,
    MessageReportRequest,
    MessageResponse,
    MessageUpdateRequest,
    NotificationPreferencesSchema,
)
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["Messaging & Notifications"])


def _ensure_member(db: Session, conversation_id: str, user_id: str) -> ConversationMember:
    member = db.scalars(
        select(ConversationMember).where(
            ConversationMember.conversation_id == conversation_id,
            ConversationMember.user_id == user_id,
        )
    ).first()
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this conversation.",
        )
    return member


def _name_map(db: Session) -> dict[str, str]:
    return {p.user_id: p.full_name for p in db.scalars(select(Profile)).all()}


@router.get("/messages/conversations", response_model=list[ConversationResponse])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ConversationResponse]:
    my_memberships = list(
        db.scalars(
            select(ConversationMember).where(
                ConversationMember.user_id == current_user.id
            )
        ).all()
    )
    if not my_memberships:
        return []
    conv_ids = [m.conversation_id for m in my_memberships]
    muted_map = {m.conversation_id: m.is_muted for m in my_memberships}
    convs = list(
        db.scalars(
            select(Conversation)
            .where(Conversation.id.in_(conv_ids))
            .order_by(desc(Conversation.updated_at))
        ).all()
    )
    all_members = list(
        db.scalars(
            select(ConversationMember).where(
                ConversationMember.conversation_id.in_(conv_ids)
            )
        ).all()
    )
    return [
        ConversationResponse(
            id=c.id,
            title=c.title,
            is_group=c.is_group,
            member_ids=[m.user_id for m in all_members if m.conversation_id == c.id],
            is_muted=muted_map.get(c.id, False),
            updated_at=c.updated_at,
        )
        for c in convs
    ]


@router.post(
    "/messages/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    payload: ConversationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationResponse:
    # Enforce blocking: cannot start 1-to-1 chat with a user who blocked or is blocked
    if not payload.is_group and payload.member_ids:
        blocked = db.scalars(
            select(CommunityBlock).where(
                (
                    (CommunityBlock.blocker_id == current_user.id)
                    & (CommunityBlock.blocked_id.in_(payload.member_ids))
                )
                | (
                    (CommunityBlock.blocked_id == current_user.id)
                    & (CommunityBlock.blocker_id.in_(payload.member_ids))
                )
            )
        ).first()
        if blocked:
            raise HTTPException(
                status_code=403, detail="Cannot message a blocked user."
            )

    conv = Conversation(
        title=payload.title,
        is_group=payload.is_group,
        created_by=current_user.id,
    )
    db.add(conv)
    db.flush()

    unique_members = list({current_user.id, *payload.member_ids})
    for uid in unique_members:
        db.add(
            ConversationMember(
                conversation_id=conv.id,
                user_id=uid,
                is_admin=(uid == current_user.id),
            )
        )
    db.commit()
    db.refresh(conv)
    return ConversationResponse(
        id=conv.id,
        title=conv.title,
        is_group=conv.is_group,
        member_ids=unique_members,
        is_muted=False,
        updated_at=conv.updated_at,
    )


@router.get(
    "/messages/conversations/{conversation_id}/messages",
    response_model=list[MessageResponse],
)
def get_messages(
    conversation_id: str,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MessageResponse]:
    _ensure_member(db, conversation_id, current_user.id)
    rows = list(
        db.scalars(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at)
            .limit(limit)
            .offset(offset)
        ).all()
    )
    names = _name_map(db)
    receipts = list(db.scalars(select(MessageReceipt)).all())
    return [
        MessageResponse(
            id=m.id,
            conversation_id=m.conversation_id,
            sender_id=m.sender_id,
            sender_name=names.get(m.sender_id, "SignBridge Member"),
            content="[Message deleted]" if m.is_deleted else m.content,
            reply_to_id=m.reply_to_id,
            is_edited=m.is_edited,
            is_deleted=m.is_deleted,
            read_by_count=sum(1 for r in receipts if r.message_id == m.id),
            created_at=m.created_at,
        )
        for m in rows
    ]


@router.post(
    "/messages/conversations/{conversation_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    conversation_id: str,
    payload: MessageCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    _ensure_member(db, conversation_id, current_user.id)
    msg = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=payload.content.strip(),
        reply_to_id=payload.reply_to_id,
    )
    db.add(msg)

    # Notify other members
    members = list(
        db.scalars(
            select(ConversationMember).where(
                ConversationMember.conversation_id == conversation_id,
                ConversationMember.user_id != current_user.id,
                ConversationMember.is_muted.is_(False),
            )
        ).all()
    )
    for m in members:
        db.add(
            Notification(
                user_id=m.user_id,
                category="Messages",
                title="New Message",
                message=payload.content[:80],
            )
        )

    db.commit()
    db.refresh(msg)
    sender_name = _name_map(db).get(current_user.id, "SignBridge Member")
    resp = MessageResponse(
        id=msg.id,
        conversation_id=msg.conversation_id,
        sender_id=msg.sender_id,
        sender_name=sender_name,
        content=msg.content,
        reply_to_id=msg.reply_to_id,
        is_edited=msg.is_edited,
        is_deleted=msg.is_deleted,
        read_by_count=0,
        created_at=msg.created_at,
    )
    await ws_manager.broadcast(
        conversation_id, {"type": "new_message", "message": resp.model_dump(mode="json")}
    )
    return resp


@router.put("/messages/{message_id}", response_model=MessageResponse)
def edit_message(
    message_id: str,
    payload: MessageUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    msg = db.scalars(select(Message).where(Message.id == message_id)).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found.")
    if msg.sender_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this message.")
    msg.content = payload.content.strip()
    msg.is_edited = True
    db.commit()
    db.refresh(msg)
    return MessageResponse(
        id=msg.id,
        conversation_id=msg.conversation_id,
        sender_id=msg.sender_id,
        sender_name=_name_map(db).get(current_user.id, "SignBridge Member"),
        content=msg.content,
        reply_to_id=msg.reply_to_id,
        is_edited=msg.is_edited,
        is_deleted=msg.is_deleted,
        read_by_count=0,
        created_at=msg.created_at,
    )


@router.delete("/messages/{message_id}", response_model=StatusMessageResponse)
def delete_message(
    message_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    msg = db.scalars(select(Message).where(Message.id == message_id)).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found.")
    if msg.sender_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this message.")
    msg.is_deleted = True
    msg.content = ""
    db.commit()
    return StatusMessageResponse(message="Message deleted.")


@router.post("/messages/{message_id}/read", response_model=StatusMessageResponse)
def mark_message_read(
    message_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    existing = db.scalars(
        select(MessageReceipt).where(
            MessageReceipt.message_id == message_id,
            MessageReceipt.user_id == current_user.id,
        )
    ).first()
    if not existing:
        db.add(MessageReceipt(message_id=message_id, user_id=current_user.id))
        db.commit()
    return StatusMessageResponse(message="Read receipt recorded.")


@router.post("/messages/{message_id}/report", response_model=StatusMessageResponse)
def report_message(
    message_id: str,
    payload: MessageReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    db.add(
        MessageReport(
            message_id=message_id,
            reporter_id=current_user.id,
            reason=payload.reason,
        )
    )
    db.commit()
    return StatusMessageResponse(message="Message reported.")


@router.post(
    "/messages/conversations/{conversation_id}/mute",
    response_model=StatusMessageResponse,
)
def toggle_mute(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    member = _ensure_member(db, conversation_id, current_user.id)
    member.is_muted = not member.is_muted
    db.commit()
    return StatusMessageResponse(
        message="Conversation muted." if member.is_muted else "Conversation unmuted."
    )


# Notification Center Extensions (reusing Notification model)
@router.put("/notifications/{notification_id}/read", response_model=StatusMessageResponse)
def put_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    n = db.scalars(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    ).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return StatusMessageResponse(message="Notification marked as read.")


@router.put("/notifications/read-all", response_model=StatusMessageResponse)
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    rows = list(
        db.scalars(
            select(Notification).where(
                Notification.user_id == current_user.id,
                Notification.is_read.is_(False),
            )
        ).all()
    )
    for r in rows:
        r.is_read = True
    db.commit()
    return StatusMessageResponse(message="All notifications marked as read.")


@router.delete("/notifications/{notification_id}", response_model=StatusMessageResponse)
def delete_notification(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatusMessageResponse:
    db.execute(
        delete(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    db.commit()
    return StatusMessageResponse(message="Notification deleted.")


@router.get("/notifications/preferences", response_model=NotificationPreferencesSchema)
def get_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationPreferencesSchema:
    pref = db.scalars(
        select(NotificationPreference).where(
            NotificationPreference.user_id == current_user.id
        )
    ).first()
    if not pref:
        return NotificationPreferencesSchema()
    return NotificationPreferencesSchema(
        messages_enabled=pref.messages_enabled,
        groups_enabled=pref.groups_enabled,
        community_enabled=pref.community_enabled,
        learning_enabled=pref.learning_enabled,
        career_enabled=pref.career_enabled,
        visual_notifications=pref.visual_notifications,
        browser_notifications=pref.browser_notifications,
        show_message_previews=pref.show_message_previews,
    )


@router.put("/notifications/preferences", response_model=NotificationPreferencesSchema)
def update_notification_preferences(
    payload: NotificationPreferencesSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationPreferencesSchema:
    pref = db.scalars(
        select(NotificationPreference).where(
            NotificationPreference.user_id == current_user.id
        )
    ).first()
    if not pref:
        pref = NotificationPreference(user_id=current_user.id)
        db.add(pref)
    for field, val in payload.model_dump().items():
        setattr(pref, field, val)
    db.commit()
    return payload


@router.websocket("/ws/{conversation_id}")
async def websocket_endpoint(websocket: WebSocket, conversation_id: str) -> None:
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
        member = db.scalars(
            select(ConversationMember).where(
                ConversationMember.conversation_id == conversation_id,
                ConversationMember.user_id == user_id,
            )
        ).first()
        if not member:
            await websocket.close(code=1008)
            return
    finally:
        db.close()

    await ws_manager.connect(conversation_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "typing":
                await ws_manager.broadcast(
                    conversation_id, {"type": "typing", "user_id": user_id}
                )
    except WebSocketDisconnect:
        ws_manager.disconnect(conversation_id, websocket)
