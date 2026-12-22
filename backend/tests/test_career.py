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

CANDIDATE = {
    "full_name": "Candidate One",
    "email": "candidate@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Deaf",
}

EMPLOYER = {
    "full_name": "Employer One",
    "email": "employer@example.com",
    "password": "StrongPassword@123",
    "confirm_password": "StrongPassword@123",
    "user_type": "Hearing",
}


def _grant_employer_role(email: str) -> None:
    db: Session = TestingSessionLocal()
    user = db.query(User).filter(User.email == email).first()
    role = db.query(Role).filter(Role.name == "Employer").first()
    assert user is not None and role is not None
    db.add(UserRole(user_id=user.id, role_id=role.id))
    db.commit()
    db.close()


def test_career_rbac_jobs_resume_and_applications():
    # Candidate cannot post jobs
    client.post("/api/auth/register", json=CANDIDATE)
    assert (
        client.post(
            "/api/career/jobs",
            json={
                "company_name": "Acme",
                "title": "Frontend Dev",
                "description": "Build accessible UI",
                "location": "Remote",
            },
        ).status_code
        == 403
    )
    client.post("/api/auth/logout")

    # Employer posts job
    client.post("/api/auth/register", json=EMPLOYER)
    _grant_employer_role("employer@example.com")
    job_res = client.post(
        "/api/career/jobs",
        json={
            "company_name": "InclusiveTech",
            "title": "Accessibility Engineer",
            "description": "Build WCAG 2.2 AA web apps",
            "required_skills": ["React", "TypeScript"],
            "location": "Bengaluru",
            "work_mode": "remote",
            "accommodations": ["Live captions", "Text-based communication"],
        },
    )
    assert job_res.status_code == 201
    job_id = job_res.json()["id"]
    client.post("/api/auth/logout")

    # Candidate searches, saves, applies, and builds resume
    client.post(
        "/api/auth/login",
        json={"email": "candidate@example.com", "password": "StrongPassword@123"},
    )
    assert len(client.get("/api/career/jobs?search=Accessibility").json()) == 1
    assert client.post(f"/api/career/jobs/{job_id}/save").status_code == 200
    assert len(client.get("/api/career/saved-jobs").json()) == 1

    app_res = client.post(
        "/api/career/applications",
        json={"job_id": job_id, "cover_note": "Excited to apply!"},
    )
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]

    # Candidate withdraws application
    w_res = client.put(
        f"/api/career/applications/{app_id}/status",
        json={"status": "Withdrawn"},
    )
    assert w_res.status_code == 200
    assert w_res.json()["status"] == "Withdrawn"

    # Resume upsert & download
    res_up = client.post(
        "/api/career/resume",
        json={
            "full_name": "Candidate One",
            "email": "candidate@example.com",
            "summary": "Full-stack developer",
            "skills": ["React", "Python"],
        },
    )
    assert res_up.status_code == 200
    assert client.get("/api/career/resume/pdf").status_code == 200
