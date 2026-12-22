from datetime import datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field

WorkMode = Literal["remote", "hybrid", "onsite"]
ApplicationStatus = Literal[
    "Saved",
    "Applied",
    "Under Review",
    "Shortlisted",
    "Interview Scheduled",
    "Selected",
    "Rejected",
    "Withdrawn",
]


class JobCreateRequest(BaseModel):
    company_name: str = Field(..., min_length=2, max_length=160)
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(..., min_length=5)
    required_skills: list[str] = Field(default_factory=list)
    qualifications: str = ""
    location: str = Field(..., min_length=2, max_length=120)
    work_mode: WorkMode = "remote"
    employment_type: str = "full-time"
    experience_level: str = "entry"
    salary_range: str | None = None
    accommodations: list[str] = Field(default_factory=list)
    is_published: bool = True


class JobUpdateRequest(BaseModel):
    title: str | None = None
    description: str | None = None
    location: str | None = None
    work_mode: WorkMode | None = None
    is_published: bool | None = None


class JobResponse(BaseModel):
    id: str
    employer_id: str
    company_name: str
    title: str
    description: str
    required_skills: list[str]
    qualifications: str
    location: str
    work_mode: str
    employment_type: str
    experience_level: str
    salary_range: str | None = None
    accommodations: list[str]
    is_published: bool
    saved: bool = False
    created_at: datetime


class ApplicationCreateRequest(BaseModel):
    job_id: str
    cover_note: str = ""
    accommodations: list[str] = Field(default_factory=list)


class ApplicationStatusUpdateRequest(BaseModel):
    status: ApplicationStatus


class ApplicationResponse(BaseModel):
    id: str
    user_id: str
    job_id: str
    job_title: str | None = None
    company_name: str | None = None
    status: str
    cover_note: str
    applied_at: datetime


class ResumeUpsertRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = None
    summary: str = ""
    education: list[dict] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    projects: list[dict] = Field(default_factory=list)
    experience: list[dict] = Field(default_factory=list)
    accommodations_requested: list[str] = Field(default_factory=list)


class ResumeResponse(ResumeUpsertRequest):
    id: str
    updated_at: datetime


class GuidanceRequest(BaseModel):
    skills: list[str] = Field(default_factory=list)
    target_role: str = Field(default="Software Developer", max_length=120)


class GuidanceResponse(BaseModel):
    mode: str
    target_role: str
    suggestions: list[str]
    disclaimer: str
