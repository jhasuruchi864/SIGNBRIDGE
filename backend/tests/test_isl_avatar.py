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
    "full_name": "Avatar Learner",
    "email": "avatar@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_isl_avatar_signs_favorites_history_and_preferences():
    assert client.get("/api/isl-avatar/signs").status_code == 401
    client.post("/api/auth/register", json=USER)

    signs = client.get("/api/isl-avatar/signs").json()
    assert len(signs) >= 4
    sign_id = signs[0]["id"]

    # Search
    assert len(client.get("/api/isl-avatar/search?q=Hello").json()) >= 1

    # View sign -> logs history
    detail = client.get(f"/api/isl-avatar/signs/{sign_id}").json()
    assert detail["verification_status"] == "verified"
    assert len(client.get("/api/isl-avatar/history").json()) == 1

    # Favorites
    assert client.post("/api/isl-avatar/favorites", json={"sign_id": sign_id}).status_code == 201
    assert len(client.get("/api/isl-avatar/favorites").json()) == 1
    assert client.delete(f"/api/isl-avatar/favorites/{sign_id}").status_code == 200

    # Practice & preferences
    assert client.post("/api/isl-avatar/practice", json={"sign_id": sign_id, "duration_seconds": 30}).status_code == 201
    pref = client.patch("/api/isl-avatar/preferences", json={"playback_speed": 0.5}).json()
    assert pref["playback_speed"] == 0.5
