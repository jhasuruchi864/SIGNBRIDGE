from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

CommMode = Literal[
    "video-captions",
    "video-text",
    "interpreter-assisted",
    "audio-transcription",
    "text-only",
]


class MeetingCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    description: str = Field(default="", max_length=1000)
    communication_mode: CommMode = "video-captions"
    scheduled_start: datetime | None = None


class MeetingUpdateRequest(BaseModel):
    title: str | None = None
    status: Literal["Scheduled", "Waiting", "Active", "Completed", "Cancelled"] | None = None
    is_locked: bool | None = None


class MeetingResponse(BaseModel):
    id: str
    host_id: str
    title: str
    description: str
    communication_mode: str
    status: str
    is_locked: bool
    scheduled_start: datetime | None = None
    created_at: datetime


class JoinMeetingRequest(BaseModel):
    invitation_token: str | None = None


class InterpreterRequestCreate(BaseModel):
    sign_language: Literal["ISL", "ASL"] = "ISL"
    interpreter_id: str | None = None
