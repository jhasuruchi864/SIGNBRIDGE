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
    "full_name": "User A",
    "email": "usera@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_communication_requires_auth():
    assert client.get("/api/communication/sessions").status_code == 401
    assert (
        client.post(
            "/api/communication/sessions",
            json={
                "session_type": "speech-to-text",
                "language": "en-IN",
                "transcript": "Hello",
                "duration": 5,
            },
        ).status_code
        == 401
    )


def test_communication_crud_and_pagination():
    client.post("/api/auth/register", json=USER_A)

    create_res = client.post(
        "/api/communication/sessions",
        json={
            "session_type": "speech-to-text",
            "language": "en-IN",
            "transcript": "Hello, how can I help you today?",
            "duration": 12,
        },
    )
    assert create_res.status_code == 201
    session_id = create_res.json()["id"]

    list_res = client.get("/api/communication/sessions?limit=10&offset=0")
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1
    assert list_res.json()["items"][0]["id"] == session_id

    get_res = client.get(f"/api/communication/sessions/{session_id}")
    assert get_res.status_code == 200
    assert get_res.json()["transcript"] == "Hello, how can I help you today?"

    del_res = client.delete(f"/api/communication/sessions/{session_id}")
    assert del_res.status_code == 200
    assert client.get("/api/communication/sessions").json()["total"] == 0

    # Clear all
    client.post(
        "/api/communication/sessions",
        json={
            "session_type": "text-to-speech",
            "language": "hi-IN",
            "transcript": "Namaste",
            "duration": 0,
        },
    )
    assert client.delete("/api/communication/sessions").status_code == 200
    assert client.get("/api/communication/sessions").json()["total"] == 0
