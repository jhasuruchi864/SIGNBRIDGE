import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.rate_limit import auth_rate_limiter
from app.main import app
from app.models.auth import Role, User, UserRole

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

REGULAR_USER = {
    "full_name": "Regular User",
    "email": "user@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}

ADMIN_USER = {
    "full_name": "Admin User",
    "email": "admin@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Hearing",
}


def _grant_admin_role(email: str) -> None:
    db: Session = TestingSessionLocal()
    user = db.query(User).filter(User.email == email).first()
    role = db.query(Role).filter(Role.name == "Administrator").first()
    assert user is not None and role is not None
    db.add(UserRole(user_id=user.id, role_id=role.id))
    db.commit()
    db.close()


def test_non_admin_rejected_from_all_admin_endpoints():
    assert client.get("/api/admin/overview").status_code == 401
    client.post("/api/auth/register", json=REGULAR_USER)
    assert client.get("/api/admin/overview").status_code == 403
    assert client.get("/api/admin/users").status_code == 403
    assert client.get("/api/admin/audit-logs").status_code == 403


def test_admin_overview_user_management_last_admin_protection_and_audit():
    reg_user = client.post("/api/auth/register", json=REGULAR_USER).json()
    client.post("/api/auth/logout")

    reg_admin = client.post("/api/auth/register", json=ADMIN_USER).json()
    _grant_admin_role("admin@example.com")

    ov = client.get("/api/admin/overview")
    assert ov.status_code == 200
    assert ov.json()["total_users"] == 2

    # Cannot deactivate last active admin
    last_admin_res = client.put(
        f"/api/admin/users/{reg_admin['id']}/status",
        json={"is_active": False, "reason": "Test"},
    )
    assert last_admin_res.status_code == 400

    # Can deactivate regular user & record audit log
    deact = client.put(
        f"/api/admin/users/{reg_user['id']}/status",
        json={"is_active": False, "reason": "Policy test"},
    )
    assert deact.status_code == 200

    logs = client.get("/api/admin/audit-logs").json()
    assert len(logs) >= 1
    assert logs[0]["action"] == "update_user_status"
