from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint_ok_when_db_connected() -> None:
    with patch("app.api.routes.health.check_database_health", return_value=(True, None)):
        response = client.get("/api/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "SignBridge API"
    assert data["database"]["connected"] is True
    assert data["database"]["detail"] == "Connected"


def test_health_endpoint_degraded_when_db_unavailable() -> None:
    with patch(
        "app.api.routes.health.check_database_health",
        return_value=(False, "Connection refused"),
    ):
        response = client.get("/api/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "degraded"
    assert data["database"]["connected"] is False
    assert data["database"]["detail"] == "Connection refused"
