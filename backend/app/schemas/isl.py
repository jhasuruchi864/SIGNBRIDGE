from datetime import datetime
from pydantic import BaseModel


class LessonSummary(BaseModel):
    id: str
    title: str
    duration_minutes: int
    order_index: int
    completed: bool = False


class CourseListItem(BaseModel):
    id: str
    slug: str
    title: str
    level: str
    description: str
    estimated_minutes: int
    lessons_count: int
    completed_lessons: int
    enrolled: bool
    quiz_id: str | None = None


class CourseDetailResponse(CourseListItem):
    lessons: list[LessonSummary]


class LessonDetailResponse(BaseModel):
    id: str
    course_id: str
    course_title: str
    title: str
    introduction: str
    objectives: list[str]
    explanation: str
    practice_activity: str
    media_reference: str
    transcript: str
    duration_minutes: int
    order_index: int
    completed: bool
    prev_lesson_id: str | None = None
    next_lesson_id: str | None = None


class QuizQuestionPublic(BaseModel):
    id: str
    question_type: str
    prompt: str
    options: list[str]


class QuizDetailResponse(BaseModel):
    id: str
    course_id: str
    title: str
    passing_score: int
    time_limit_seconds: int
    questions: list[QuizQuestionPublic]


class QuizSubmitRequest(BaseModel):
    answers: dict[str, str]


class QuizQuestionFeedback(BaseModel):
    question_id: str
    correct: bool
    correct_answer: str
    explanation: str


class QuizSubmitResponse(BaseModel):
    score: int
    passed: bool
    total_questions: int
    correct_count: int
    feedback: list[QuizQuestionFeedback]


class AchievementItem(BaseModel):
    id: str
    code: str
    title: str
    description: str
    earned: bool
    earned_at: datetime | None = None


class CertificateItem(BaseModel):
    id: str
    course_id: str
    course_title: str
    certificate_code: str
    issued_at: datetime
    disclaimer: str = "SignBridge Platform-Issued Learning Certificate (Not Government Accreditation)"


class ISLProgressResponse(BaseModel):
    enrolled_courses: int
    completed_lessons: int
    total_lessons: int
    overall_percent: int
    passed_quizzes: int
    learning_minutes: int
    current_level: str
    certificates_count: int
