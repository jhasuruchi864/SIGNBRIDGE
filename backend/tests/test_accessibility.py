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

TEST_USER = {
    "full_name": "Aarav Sharma",
    "email": "a11y@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_accessibility_settings_requires_auth():
    assert client.get("/api/users/accessibility-settings").status_code == 401
    assert client.put("/api/users/accessibility-settings", json={}).status_code == 401


def test_accessibility_settings_defaults_and_persistence():
    client.post("/api/auth/register", json=TEST_USER)

    get_res = client.get("/api/users/accessibility-settings")
    assert get_res.status_code == 200
    defaults = get_res.json()
    assert defaults["font_size"] == "medium"
    assert defaults["theme"] == "light"
    assert defaults["captions_enabled"] is True

    updated_payload = {
        **defaults,
        "font_size": "extra-large",
        "font_family": "dyslexia-friendly",
        "contrast_mode": "high",
        "theme": "dark",
        "reduce_motion": True,
        "large_touch_targets": True,
    }
    put_res = client.put("/api/users/accessibility-settings", json=updated_payload)
    assert put_res.status_code == 200
    saved = put_res.json()
    assert saved["font_size"] == "extra-large"
    assert saved["theme"] == "dark"
    assert saved["contrast_mode"] == "high"
    assert saved["reduce_motion"] is True

    # Reload persistence
    reload_res = client.get("/api/users/accessibility-settings")
    assert reload_res.status_code == 200
    assert reload_res.json()["font_family"] == "dyslexia-friendly"
