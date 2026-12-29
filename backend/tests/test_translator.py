from unittest.mock import patch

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
    "full_name": "Translator User",
    "email": "trans@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}


def test_translator_unconfigured_provider_and_mocked_translation():
    assert client.get("/api/translator/languages").status_code == 401
    client.post("/api/auth/register", json=USER)

    langs = client.get("/api/translator/languages").json()
    assert len(langs["languages"]) == 15

    # Honest 503 when no provider configured
    unconf = client.post(
        "/api/translator/text",
        json={"text": "Hello", "source_language": "en", "target_language": "hi"},
    )
    assert unconf.status_code == 503

    # Mocked provider success + history + favorites + phrases
    with patch(
        "app.api.routes.translator.translate_with_provider",
        return_value=("नमस्ते", "mock-provider"),
    ):
        res = client.post(
            "/api/translator/text",
            json={
                "text": "Hello",
                "source_language": "en",
                "target_language": "hi",
                "save_to_history": True,
            },
        )
    assert res.status_code == 200
    assert res.json()["translated_text"] == "नमस्ते"

    hist = client.get("/api/translator/history").json()
    assert len(hist) == 1

    fav = client.post(
        "/api/translator/favorites",
        json={
            "source_language": "en",
            "target_language": "hi",
            "source_text": "Hello",
            "translated_text": "नमस्ते",
        },
    )
    assert fav.status_code == 201
    assert len(client.get("/api/translator/favorites").json()) == 1

    phrase = client.post(
        "/api/translator/phrases",
        json={"category": "Greetings", "phrase_text": "Good morning", "language_code": "en"},
    )
    assert phrase.status_code == 201
