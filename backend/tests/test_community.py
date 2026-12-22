from datetime import datetime, timedelta, timezone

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

USER1 = {
    "full_name": "Member One",
    "email": "m1@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_community_requires_auth():
    assert client.get("/api/community/feed").status_code == 401
    assert client.get("/api/community/groups").status_code == 401


def test_community_posts_groups_events_and_safety():
    reg = client.post("/api/auth/register", json=USER1)
    user_id = reg.json()["id"]

    # Self-follow & self-block prevented
    assert client.post(f"/api/community/users/{user_id}/follow").status_code == 400
    assert client.post(f"/api/community/users/{user_id}/block").status_code == 400

    # Create post, like, comment, save, report
    post_res = client.post(
        "/api/community/posts",
        json={"content": "Hello SignBridge community!", "post_type": "text"},
    )
    assert post_res.status_code == 201
    pid = post_res.json()["id"]

    assert client.post(f"/api/community/posts/{pid}/like").status_code == 200
    assert client.post(f"/api/community/posts/{pid}/save").status_code == 200
    assert len(client.get("/api/community/saved-posts").json()) == 1

    c_res = client.post(
        f"/api/community/posts/{pid}/comments",
        json={"content": "Welcome!"},
    )
    assert c_res.status_code == 201
    cid = c_res.json()["id"]
    assert (
        client.post(
            f"/api/community/comments/{cid}/reply",
            json={"content": "Thank you!"},
        ).status_code
        == 201
    )

    # Create group & event
    grp_res = client.post(
        "/api/community/groups",
        json={"name": "ISL Learners", "description": "Practice ISL together"},
    )
    assert grp_res.status_code == 201

    ev_res = client.post(
        "/api/community/events",
        json={
            "title": "ISL Weekend Workshop",
            "description": "Beginner-friendly online session",
            "event_date": (datetime.now(timezone.utc) + timedelta(days=5)).isoformat(),
            "location": "Online",
        },
    )
    assert ev_res.status_code == 201
    assert (
        client.post(f"/api/community/events/{ev_res.json()['id']}/register").status_code
        == 200
    )

    # Report
    assert (
        client.post(
            "/api/community/reports",
            json={"target_type": "post", "target_id": pid, "reason": "Spam"},
        ).status_code
        == 201
    )
