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

USER = {
    "full_name": "Safety User",
    "email": "safety@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_emergency_requires_auth():
    assert client.get("/api/emergency/contacts").status_code == 401
    assert client.get("/api/emergency/requests").status_code == 401


def test_emergency_contacts_sos_confirm_acknowledge_and_cancel():
    client.post("/api/auth/register", json=USER)

    # Add trusted contact
    c_res = client.post(
        "/api/emergency/contacts",
        json={
            "name": "Priya",
            "phone": "+919876543210",
            "relationship_label": "Sister",
            "is_primary": True,
        },
    )
    assert c_res.status_code == 201
    cid = c_res.json()["id"]

    # Create SOS draft (Pending Confirmation)
    req_res = client.post(
        "/api/emergency/requests",
        json={
            "emergency_type": "Communication assistance",
            "description": "Need text communication support",
            "location_shared": False,
            "contact_ids": [cid],
        },
    )
    assert req_res.status_code == 201
    rid = req_res.json()["id"]
    assert req_res.json()["status"] == "Pending Confirmation"

    # Confirm SOS
    conf_res = client.post(f"/api/emergency/requests/{rid}/confirm")
    assert conf_res.status_code == 200
    assert conf_res.json()["status"] == "Submitted"
    ack_token = conf_res.json()["acknowledgement_token"]
    assert ack_token is not None

    # Acknowledge with token
    ack_res = client.post(
        f"/api/emergency/requests/{rid}/acknowledge",
        json={"token": ack_token},
    )
    assert ack_res.status_code == 200
    assert ack_res.json()["status"] == "Acknowledged"

    # Cancel another request
    req2 = client.post(
        "/api/emergency/requests",
        json={"emergency_type": "Travel assistance", "description": "Lost"},
    ).json()
    cancel_res = client.post(f"/api/emergency/requests/{req2['id']}/cancel")
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"
