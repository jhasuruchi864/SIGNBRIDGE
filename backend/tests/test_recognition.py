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
    "full_name": "Test Signer",
    "email": "signer@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_recognition_requires_auth():
    assert client.get("/api/sign-recognition/models").status_code == 401
    assert client.get("/api/sign-recognition/history").status_code == 401


def test_recognition_models_predict_and_history():
    client.post("/api/auth/register", json=USER)

    models_res = client.get("/api/sign-recognition/models")
    assert models_res.status_code == 200
    assert models_res.json()["available"] is False

    # Honest model_unavailable response when no trained model exists
    pred_res = client.post(
        "/api/sign-recognition/predict",
        json={"mode": "alphabet", "landmarks": [], "threshold": 0.7},
    )
    assert pred_res.status_code == 200
    assert pred_res.json()["status"] == "model_unavailable"

    # Save session
    save_res = client.post(
        "/api/sign-recognition/sessions",
        json={
            "mode": "alphabet",
            "recognized_text": "HELLO",
            "duration": 10,
            "model_version": None,
        },
    )
    assert save_res.status_code == 201
    sid = save_res.json()["id"]

    hist = client.get("/api/sign-recognition/history").json()
    assert len(hist) == 1
    assert hist[0]["recognized_text"] == "HELLO"

    assert client.delete(f"/api/sign-recognition/history/{sid}").status_code == 200
    assert client.get("/api/sign-recognition/history").json() == []
