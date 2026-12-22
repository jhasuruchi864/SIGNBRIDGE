from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.rate_limit import auth_rate_limiter
from app.main import app
from app.models.auth import Role, User, UserRole

SQLALCHEMY_TEST_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = override_get_db
    auth_rate_limiter.reset()
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


client = TestClient(app)

STUDENT = {
    "full_name": "Student One",
    "email": "student@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}

TEACHER = {
    "full_name": "Teacher One",
    "email": "teacher@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Hearing",
}


def _grant_teacher_role(email: str) -> None:
    db: Session = TestingSessionLocal()
    user = db.query(User).filter(User.email == email).first()
    role = db.query(Role).filter(Role.name == "Teacher").first()
    assert user is not None and role is not None
    db.add(UserRole(user_id=user.id, role_id=role.id))
    db.commit()
    db.close()


def test_education_rbac_and_full_flow():
    # Student cannot create a course
    client.post("/api/auth/register", json=STUDENT)
    forbidden = client.post(
        "/api/education/courses",
        json={
            "title": "Accessible Math",
            "description": "Visual math course",
            "subject": "Mathematics",
            "category": "STEM",
            "is_published": True,
        },
    )
    assert forbidden.status_code == 403
    client.post("/api/auth/logout")

    # Teacher creates a published course, assignment, and announcement
    client.post("/api/auth/register", json=TEACHER)
    _grant_teacher_role("teacher@example.com")

    course_res = client.post(
        "/api/education/courses",
        json={
            "title": "Accessible Science",
            "description": "Captioned & ISL-friendly science",
            "subject": "Science",
            "category": "STEM",
            "is_published": True,
        },
    )
    assert course_res.status_code == 201
    course_id = course_res.json()["id"]

    assign_res = client.post(
        "/api/education/assignments",
        json={
            "course_id": course_id,
            "title": "Week 1 Reflection",
            "description": "Summarize key concepts",
            "due_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "max_marks": 100,
        },
    )
    assert assign_res.status_code == 201
    assign_id = assign_res.json()["id"]
    client.post("/api/auth/logout")

    # Student enrolls and submits assignment
    client.post(
        "/api/auth/login",
        json={"email": "student@example.com", "password": "StrongPassword@123"},
    )
    assert client.post(f"/api/education/courses/{course_id}/enroll").status_code == 200
    assert len(client.get("/api/education/my-courses").json()) == 1

    sub_res = client.post(
        f"/api/education/assignments/{assign_id}/submit",
        json={"answer_text": "My reflection on accessible science."},
    )
    assert sub_res.status_code == 201
    sub_id = sub_res.json()["id"]
    client.post("/api/auth/logout")

    # Teacher grades submission
    client.post(
        "/api/auth/login",
        json={"email": "teacher@example.com", "password": "StrongPassword@123"},
    )
    grade_res = client.put(
        f"/api/education/submissions/{sub_id}/grade",
        json={"marks_awarded": 95, "comment": "Great work!"},
    )
    assert grade_res.status_code == 200
    assert grade_res.json()["marks_awarded"] == 95
