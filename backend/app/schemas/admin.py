from typing import Literal
from pydantic import BaseModel, Field


class UserStatusUpdateRequest(BaseModel):
    is_active: bool
    reason: str = Field(default="", max_length=500)


class UserRolesUpdateRequest(BaseModel):
    roles: list[Literal["User", "Teacher", "Employer", "Moderator", "Administrator"]]
    reason: str = Field(default="", max_length=500)


class VerificationDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    notes: str = Field(default="", max_length=1000)


class CoursePublishRequest(BaseModel):
    is_published: bool
    reason: str = Field(default="", max_length=500)


class ReportActionRequest(BaseModel):
    status: Literal["under_review", "resolved", "dismissed"]
    hide_content: bool = False
    notes: str = Field(default="", max_length=1000)
