from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

PostType = Literal["text", "image", "educational", "experience", "question", "video"]


class PostCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    post_type: PostType = "text"
    group_id: str | None = None


class PostUpdateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)


class PostResponse(BaseModel):
    id: str
    author_id: str
    author_name: str
    group_id: str | None = None
    post_type: str
    content: str
    likes_count: int
    comments_count: int
    liked_by_me: bool
    saved_by_me: bool
    created_at: datetime


class CommentCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class CommentResponse(BaseModel):
    id: str
    post_id: str
    author_id: str
    author_name: str
    parent_comment_id: str | None = None
    content: str
    created_at: datetime


class GroupCreateRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., min_length=5, max_length=1000)
    is_private: bool = False


class GroupResponse(BaseModel):
    id: str
    name: str
    description: str
    is_private: bool
    members_count: int
    joined: bool


class EventCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(..., min_length=5)
    event_date: datetime
    location: str = Field(..., min_length=2, max_length=160)
    accessibility_info: str = "ISL Interpretation & Live Captions"
    capacity: int = Field(default=100, ge=1, le=10000)


class EventResponse(BaseModel):
    id: str
    title: str
    description: str
    event_date: datetime
    location: str
    accessibility_info: str
    capacity: int
    registered: bool


class ReportCreateRequest(BaseModel):
    target_type: Literal["post", "comment", "user", "group"]
    target_id: str
    reason: str = Field(..., min_length=2, max_length=64)
    details: str = Field(default="", max_length=1000)
