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

USER_A = {
    "full_name": "Alice",
    "email": "alice@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_messaging_and_notifications_flow():
    assert client.get("/api/messages/conversations").status_code == 401
    client.post("/api/auth/register", json=USER_A)

    conv_res = client.post(
        "/api/messages/conversations",
        json={"title": "ISL Study Group", "is_group": True, "member_ids": []},
    )
    assert conv_res.status_code == 201
    cid = conv_res.json()["id"]

    msg_res = client.post(
        f"/api/messages/conversations/{cid}/messages",
        json={"content": "Hello everyone!"},
    )
    assert msg_res.status_code == 201
    mid = msg_res.json()["id"]

    # Edit & read receipt
    assert (
        client.put(f"/api/messages/{mid}", json={"content": "Hello team!"}).json()[
            "is_edited"
        ]
        is True
    )
    assert client.post(f"/api/messages/{mid}/read").status_code == 200
    assert (
        client.post(f"/api/messages/conversations/{cid}/mute").status_code == 200
    )

    # Notification preferences & read-all
    pref_res = client.put(
        "/api/notifications/preferences",
        json={
            "messages_enabled": True,
            "groups_enabled": True,
            "community_enabled": False,
            "learning_enabled": True,
            "career_enabled": True,
            "visual_notifications": True,
            "browser_notifications": False,
            "show_message_previews": False,
        },
    )
    assert pref_res.status_code == 200
    assert pref_res.json()["show_message_previews"] is False
    assert client.put("/api/notifications/read-all").status_code == 200
