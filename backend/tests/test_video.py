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

HOST = {
    "full_name": "Host User",
    "email": "host@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}

GUEST = {
    "full_name": "Guest User",
    "email": "guest@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Hearing",
}


def test_video_meeting_invitations_join_and_history():
    assert client.get("/api/video-meetings").status_code == 401
    client.post("/api/auth/register", json=HOST)

    m_res = client.post(
        "/api/video-meetings",
        json={"title": "ISL Practice Call", "communication_mode": "video-captions"},
    )
    assert m_res.status_code == 201
    mid = m_res.json()["id"]

    inv_res = client.post(f"/api/video-meetings/{mid}/invitations")
    assert inv_res.status_code == 200
    token = inv_res.json()["invitation_token"]
    client.post("/api/auth/logout")

    # Guest cannot join without token
    client.post("/api/auth/register", json=GUEST)
    assert client.post(f"/api/video-meetings/{mid}/join", json={}).status_code == 403

    # Guest joins with valid token
    join_res = client.post(
        f"/api/video-meetings/{mid}/join", json={"invitation_token": token}
    )
    assert join_res.status_code == 200
    assert len(client.get(f"/api/video-meetings/{mid}/participants").json()) == 2

    # Leave & check call history
    assert client.post(f"/api/video-meetings/{mid}/leave").status_code == 200
    assert len(client.get("/api/video-call-history").json()) == 1
