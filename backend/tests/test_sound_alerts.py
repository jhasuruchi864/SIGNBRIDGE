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


def _register():
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Sound Alert User",
            "email": "sound_user@example.com",
            "password": "Password123!",
            "confirm_password": "Password123!",
            "user_type": "Deaf",
        },
    )
    assert res.status_code == 201


def test_sound_alerts_model_status_preferences_and_monitoring():
    _register()

    status_res = client.get("/api/sound-alerts/model-status")
    assert status_res.status_code == 200
    assert status_res.json()["configured"] is False

    pref_res = client.patch(
        "/api/sound-alerts/preferences",
        json={"confidence_threshold": 0.8, "enable_vibration": True, "visual_alert_style": "high_contrast"},
    )
    assert pref_res.status_code == 200
    assert pref_res.json()["confidence_threshold"] == 0.8

    start_res = client.post("/api/sound-alerts/monitoring/start", json={"device_label": "Built-in Mic"})
    assert start_res.status_code == 201
    session_id = start_res.json()["id"]

    classify_res = client.post("/api/sound-alerts/classify", json={"rms_energy": 0.25, "session_id": session_id})
    assert classify_res.status_code == 200
    assert classify_res.json()["status"] == "unconfigured"

    stop_res = client.post(f"/api/sound-alerts/monitoring/{session_id}/stop", json={"duration_seconds": 12})
    assert stop_res.status_code == 200
    assert stop_res.json()["status"] == "stopped"

    hist_res = client.get("/api/sound-alerts/history")
    assert hist_res.status_code == 200
    assert hist_res.json() == []
