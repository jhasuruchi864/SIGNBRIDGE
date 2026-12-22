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

USER_1 = {
    "full_name": "User One",
    "email": "u1@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}

USER_2 = {
    "full_name": "User Two",
    "email": "u2@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Hearing",
}


def test_idor_protection_across_private_resources():
    # User 1 creates private emergency request & private conversation
    client.post("/api/auth/register", json=USER_1)
    sos = client.post(
        "/api/emergency/requests",
        json={"emergency_type": "Medical emergency", "description": "Private"},
    ).json()
    conv = client.post(
        "/api/messages/conversations",
        json={"title": "Private Chat", "is_group": False, "member_ids": []},
    ).json()
    client.post("/api/auth/logout")

    # User 2 cannot access User 1's emergency request or conversation
    client.post("/api/auth/register", json=USER_2)
    assert client.get(f"/api/emergency/requests/{sos['id']}").status_code == 404
    assert (
        client.get(f"/api/messages/conversations/{conv['id']}/messages").status_code
        == 403
    )

    # User 2 cannot access Teacher, Employer, or Admin endpoints
    assert (
        client.post(
            "/api/education/courses",
            json={
                "title": "Hack",
                "description": "Unauthorized",
                "subject": "CS",
                "category": "Tech",
            },
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/career/jobs",
            json={
                "company_name": "Hack",
                "title": "Dev",
                "description": "Unauthorized",
                "location": "Remote",
            },
        ).status_code
        == 403
    )
    assert client.get("/api/admin/overview").status_code == 403


def test_sqli_input_handled_safely_by_orm():
    client.post("/api/auth/register", json=USER_1)
    res = client.get("/api/career/jobs?search=' OR '1'='1")
    assert res.status_code == 200
    assert res.json() == []
