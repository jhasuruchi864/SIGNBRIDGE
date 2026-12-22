from datetime import datetime
from pydantic import BaseModel, Field


class CourseCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(..., min_length=5)
    subject: str = Field(..., min_length=2, max_length=80)
    category: str = Field(..., min_length=2, max_length=64)
    thumbnail_url: str | None = None
    objectives: list[str] = Field(default_factory=list)
    is_published: bool = False


class CourseUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=160)
    description: str | None = None
    subject: str | None = None
    category: str | None = None
    is_published: bool | None = None


class CourseResponse(BaseModel):
    id: str
    teacher_id: str
    title: str
    description: str
    subject: str
    category: str
    thumbnail_url: str | None = None
    objectives: list[str]
    is_published: bool
    enrolled: bool = False
    progress_percent: int = 0
    created_at: datetime


class AssignmentCreateRequest(BaseModel):
    course_id: str
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(..., min_length=5)
    instructions: str = ""
    due_at: datetime
    max_marks: int = Field(default=100, ge=1, le=1000)


class AssignmentResponse(BaseModel):
    id: str
    course_id: str
    title: str
    description: str
    instructions: str
    due_at: datetime
    max_marks: int
    is_published: bool


class SubmissionCreateRequest(BaseModel):
    answer_text: str = Field(..., min_length=1, max_length=20000)


class GradeSubmissionRequest(BaseModel):
    marks_awarded: int = Field(..., ge=0, le=1000)
    comment: str = Field(default="", max_length=2000)


class SubmissionResponse(BaseModel):
    id: str
    assignment_id: str
    student_id: str
    answer_text: str
    status: str
    marks_awarded: int | None = None
    feedback: str | None = None
    submitted_at: datetime


class AnnouncementCreateRequest(BaseModel):
    course_id: str
    title: str = Field(..., min_length=3, max_length=160)
    message: str = Field(..., min_length=3)


class AnnouncementResponse(BaseModel):
    id: str
    course_id: str
    author_id: str
    title: str
    message: str
    created_at: datetime


class EducationProgressResponse(BaseModel):
    enrolled_courses: int
    completed_assignments: int
    total_assignments: int
    average_marks: float
