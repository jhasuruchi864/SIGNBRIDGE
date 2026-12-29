from __future__ import annotations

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
def setup_db():
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = override_get_db
    auth_rate_limiter.reset()
    yield
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def _register(email: str = "practice_user@example.com") -> None:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Practice User",
            "email": email,
            "password": "Password123!",
            "confirm_password": "Password123!",
            "user_type": "Deaf",
        },
    )
    assert res.status_code == 201, res.text


def test_smart_isl_practice_session_and_feedback():
    _register()

    signs_res = client.get("/api/isl-avatar/signs")
    assert signs_res.status_code == 200
    sign_id = signs_res.json()[0]["id"]

    sess_res = client.post(
        "/api/isl-practice/sessions",
        json={"sign_id": sign_id, "mode": "guided", "recording_consented": False},
    )
    assert sess_res.status_code == 201
    session_id = sess_res.json()["id"]

    fail_res = client.post(
        f"/api/isl-practice/sessions/{session_id}/attempts",
        json={"hands_detected": 0, "landmark_confidence": 0.0, "sequence_frames": 1, "duration_seconds": 5},
    )
    assert fail_res.status_code == 200
    assert fail_res.json()["is_successful"] is False
    assert fail_res.json()["feedback"][0]["category"] == "hand_visibility"

    ok_res = client.post(
        f"/api/isl-practice/sessions/{session_id}/attempts",
        json={"hands_detected": 2, "landmark_confidence": 0.92, "sequence_frames": 12, "duration_seconds": 20},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["is_successful"] is True

    prog_res = client.get("/api/isl-practice/progress")
    assert prog_res.status_code == 200
    assert prog_res.json()["total_sessions"] == 1
    assert prog_res.json()["successful_attempts"] == 1

    ach_res = client.get("/api/isl-practice/achievements")
    assert ach_res.status_code == 200
    assert len(ach_res.json()) >= 1

    pref_res = client.patch(
        "/api/isl-practice/preferences",
        json={"playback_speed": 0.75, "show_landmark_overlay": True},
    )
    assert pref_res.status_code == 200
    assert pref_res.json()["playback_speed"] == 0.75

    del_res = client.delete(f"/api/isl-practice/sessions/{session_id}")
    assert del_res.status_code == 200
