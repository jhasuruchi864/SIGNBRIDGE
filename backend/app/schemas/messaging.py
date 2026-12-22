from datetime import datetime
from pydantic import BaseModel, Field


class ConversationCreateRequest(BaseModel):
    title: str | None = Field(default=None, max_length=120)
    is_group: bool = False
    member_ids: list[str] = Field(default_factory=list)


class ConversationResponse(BaseModel):
    id: str
    title: str | None = None
    is_group: bool
    member_ids: list[str]
    is_muted: bool = False
    updated_at: datetime


class MessageCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    reply_to_id: str | None = None


class MessageUpdateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)


class MessageResponse(BaseModel):
    id: str
    conversation_id: str
    sender_id: str
    sender_name: str
    content: str
    reply_to_id: str | None = None
    is_edited: bool
    is_deleted: bool
    read_by_count: int
    created_at: datetime


class MessageReportRequest(BaseModel):
    reason: str = Field(..., min_length=2, max_length=120)


class NotificationPreferencesSchema(BaseModel):
    messages_enabled: bool = True
    groups_enabled: bool = True
    community_enabled: bool = True
    learning_enabled: bool = True
    career_enabled: bool = True
    visual_notifications: bool = True
    browser_notifications: bool = False
    show_message_previews: bool = True
