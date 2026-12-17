from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

SessionType = Literal["speech-to-text", "text-to-speech"]


class CreateSessionRequest(BaseModel):
    session_type: SessionType
    language: str = Field(default="en-IN", min_length=2, max_length=32)
    transcript: str = Field(..., min_length=1, max_length=20000)
    duration: int = Field(default=0, ge=0, le=86400)


class CommunicationSessionResponse(BaseModel):
    id: str
    session_type: str
    language: str
    transcript: str
    duration: int
    created_at: datetime
    updated_at: datetime


class CommunicationSessionsListResponse(BaseModel):
    items: list[CommunicationSessionResponse]
    total: int
    limit: int
    offset: int
