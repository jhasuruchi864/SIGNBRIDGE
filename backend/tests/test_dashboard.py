import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.rate_limit import auth_rate_limiter
from app.main import app
from app.models.auth import User
from app.models.dashboard import LearningProgress, Notification, UserActivity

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

TEST_USER = {
    "full_name": "Suruchi Jha",
    "email": "suruchi@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_dashboard_requires_authentication():
    assert client.get("/api/dashboard/overview").status_code == 401
    assert client.get("/api/dashboard/activities").status_code == 401
    assert client.get("/api/dashboard/recommendations").status_code == 401
    assert client.get("/api/notifications").status_code == 401


def test_dashboard_empty_states_for_new_user():
    reg = client.post("/api/auth/register", json=TEST_USER)
    assert reg.status_code == 201

    overview = client.get("/api/dashboard/overview")
    assert overview.status_code == 200
    data = overview.json()
    assert data["user"]["email"] == "suruchi@example.com"
    assert data["learning"]["enrolled_courses"] == 0
    assert data["learning"]["completed_lessons"] == 0
    assert data["learning"]["progress_percent"] == 0
    assert data["unread_notifications_count"] == 0

    assert client.get("/api/dashboard/activities").json()["items"] == []
    assert client.get("/api/dashboard/recommendations").json()["items"] == []
    assert client.get("/api/notifications").json()["items"] == []


def test_dashboard_with_real_db_records_and_mark_read():
    client.post("/api/auth/register", json=TEST_USER)

    db: Session = TestingSessionLocal()
    user = db.query(User).filter(User.email == "suruchi@example.com").first()
    assert user is not None

    db.add(
        LearningProgress(
            user_id=user.id,
            course_title="ISL Basics",
            lesson_title="Greetings & Introductions",
            completed=True,
            saved=True,
            progress_percent=100,
        )
    )
    db.add(
        UserActivity(
            user_id=user.id,
            event_type="lesson",
            title="Completed Greetings & Introductions",
            href="/dashboard/learning",
        )
    )
    notif = Notification(
        user_id=user.id,
        category="Course Update",
        title="New ISL Lesson Available",
        message="Check out Everyday Phrases in ISL Academy.",
    )
    db.add(notif)
    db.commit()
    notif_id = notif.id
    db.close()

    overview = client.get("/api/dashboard/overview").json()
    assert overview["learning"]["enrolled_courses"] == 1
    assert overview["learning"]["completed_lessons"] == 1
    assert overview["learning"]["progress_percent"] == 100
    assert overview["unread_notifications_count"] == 1

    mark_res = client.patch(f"/api/notifications/{notif_id}/read")
    assert mark_res.status_code == 200
    assert mark_res.json()["is_read"] is True
    assert client.get("/api/notifications").json()["unread_count"] == 0
