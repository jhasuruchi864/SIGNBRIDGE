import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.rate_limit import auth_rate_limiter
from app.main import app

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

LEARNER = {
    "full_name": "Suruchi Jha",
    "email": "learner@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_isl_requires_auth():
    assert client.get("/api/isl/courses").status_code == 401
    assert client.get("/api/isl/progress").status_code == 401


def test_isl_full_learning_flow_and_certificate():
    client.post("/api/auth/register", json=LEARNER)

    courses = client.get("/api/isl/courses").json()
    assert len(courses) == 3
    beginner = courses[0]
    assert beginner["level"] == "Beginner"

    # Enroll
    assert client.post(f"/api/isl/courses/{beginner['id']}/enroll").status_code == 200

    # Complete all lessons in Beginner course
    detail = client.get(f"/api/isl/courses/{beginner['id']}").json()
    for lesson in detail["lessons"]:
        lesson_res = client.get(f"/api/isl/lessons/{lesson['id']}")
        assert lesson_res.status_code == 200
        assert client.post(f"/api/isl/lessons/{lesson['id']}/complete").status_code == 200

    # Submit quiz with all correct answers
    quiz = client.get(f"/api/isl/quizzes/{beginner['quiz_id']}").json()
    answers = {}
    for q in quiz["questions"]:
        if "alphabet" in q["prompt"].lower():
            answers[q["id"]] = "Two-handed fingerspelling"
        else:
            answers[q["id"]] = "True"

    submit_res = client.post(
        f"/api/isl/quizzes/{beginner['quiz_id']}/submit",
        json={"answers": answers},
    ).json()
    assert submit_res["passed"] is True
    assert submit_res["score"] == 100

    # Certificate should now be issued
    certs = client.get("/api/isl/certificates").json()
    assert len(certs) == 1
    dl = client.get(f"/api/isl/certificates/{certs[0]['id']}/download")
    assert dl.status_code == 200
    assert "SIGNBRIDGE ISL LEARNING ACADEMY" in dl.text

    # Progress & achievements
    progress = client.get("/api/isl/progress").json()
    assert progress["completed_lessons"] == len(detail["lessons"])
    assert progress["certificates_count"] == 1
