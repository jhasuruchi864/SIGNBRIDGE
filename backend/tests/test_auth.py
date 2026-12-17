from datetime import datetime, timedelta, timezone

import pytest
from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.dependencies import require_roles
from app.core.database import Base, get_db
from app.core.rate_limit import auth_rate_limiter
from app.core.security import hash_token
from app.main import app
from app.models.auth import PasswordResetToken, User

SQLALCHEMY_TEST_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@app.get("/api/test-admin-only")
def admin_only_test_route(_: User = Depends(require_roles("Administrator"))) -> dict:
    return {"ok": True}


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

VALID_USER = {
    "full_name": "Aarav Sharma",
    "email": "aarav@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
    "preferred_communication_methods": ["Sign Language", "Captions"],
}


def test_register_success_and_me():
    res = client.post("/api/auth/register", json=VALID_USER)
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "aarav@example.com"
    assert data["roles"] == ["User"]
    assert data["profile"]["user_type"] == "Deaf"
    assert "password_hash" not in data

    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "aarav@example.com"


def test_register_duplicate_email():
    client.post("/api/auth/register", json=VALID_USER)
    res = client.post("/api/auth/register", json=VALID_USER)
    assert res.status_code == 409


def test_register_invalid_email_weak_password_and_mismatch():
    bad_email = {**VALID_USER, "email": "not-an-email"}
    assert client.post("/api/auth/register", json=bad_email).status_code == 422

    weak_pw = {**VALID_USER, "password": "123", "confirm_password": "123"}
    assert client.post("/api/auth/register", json=weak_pw).status_code == 422

    mismatch = {**VALID_USER, "confirm_password": "DifferentPassword@123"}
    assert client.post("/api/auth/register", json=mismatch).status_code == 422


def test_login_logout_and_wrong_password():
    client.post("/api/auth/register", json=VALID_USER)
    client.post("/api/auth/logout")

    # Wrong password
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "WrongPassword@1"},
    )
    assert bad_login.status_code == 401

    # Correct login
    good_login = client.post(
        "/api/auth/login",
        json={
            "email": "aarav@example.com",
            "password": "StrongPassword@123",
            "remember_me": True,
        },
    )
    assert good_login.status_code == 200
    assert client.get("/api/auth/me").status_code == 200

    # Logout
    logout_res = client.post("/api/auth/logout")
    assert logout_res.status_code == 200
    assert client.get("/api/auth/me").status_code == 401


def test_forgot_and_reset_password_and_expired_token():
    client.post("/api/auth/register", json=VALID_USER)

    # Generic response even for unknown email
    unknown_res = client.post(
        "/api/auth/forgot-password", json={"email": "unknown@example.com"}
    )
    assert unknown_res.status_code == 200

    # Expired token test
    db: Session = TestingSessionLocal()
    user = db.query(User).filter(User.email == "aarav@example.com").first()
    assert user is not None

    expired_raw = "expired-token-value-123456"
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(expired_raw),
            expires_at=datetime.now(timezone.utc) - timedelta(minutes=5),
        )
    )
    valid_raw = "valid-token-value-123456"
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(valid_raw),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
        )
    )
    db.commit()
    db.close()

    expired_res = client.post(
        "/api/auth/reset-password",
        json={
            "token": expired_raw,
            "new_password": "NewStrongPassword@123",
            "confirm_new_password": "NewStrongPassword@123",
        },
    )
    assert expired_res.status_code == 400

    valid_res = client.post(
        "/api/auth/reset-password",
        json={
            "token": valid_raw,
            "new_password": "NewStrongPassword@123",
            "confirm_new_password": "NewStrongPassword@123",
        },
    )
    assert valid_res.status_code == 200

    # Verify new password works
    login_res = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "NewStrongPassword@123"},
    )
    assert login_res.status_code == 200


def test_rbac_and_profile_update():
    # Unauthenticated
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/test-admin-only").status_code == 401

    client.post("/api/auth/register", json=VALID_USER)

    # Normal user cannot access admin route
    assert client.get("/api/test-admin-only").status_code == 403

    # Profile update
    update_res = client.put(
        "/api/users/profile",
        json={
            "full_name": "Aarav S.",
            "user_type": "Hard-of-Hearing",
            "preferred_language": "Indian Sign Language (ISL)",
            "preferred_communication_methods": ["Sign Language", "Text"],
            "high_contrast": True,
            "captions_enabled": True,
            "sign_avatar_speed": "fast",
        },
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["profile"]["full_name"] == "Aarav S."
    assert updated["profile"]["user_type"] == "Hard-of-Hearing"
    assert updated["accessibility_settings"]["high_contrast"] is True
