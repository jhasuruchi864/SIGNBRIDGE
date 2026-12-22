from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_roles
from app.core.database import get_db
from app.models.auth import User
from app.models.career import (
    CareerApplication,
    CareerCompany,
    CareerInternship,
    CareerJob,
    CareerResume,
    CareerSavedJob,
)
from app.schemas.auth import MessageResponse
from app.schemas.career import (
    ApplicationCreateRequest,
    ApplicationResponse,
    ApplicationStatusUpdateRequest,
    GuidanceRequest,
    GuidanceResponse,
    JobCreateRequest,
    JobResponse,
    JobUpdateRequest,
    ResumeResponse,
    ResumeUpsertRequest,
)

router = APIRouter(prefix="/career", tags=["Career Hub"])


def _is_employer_or_admin(user: User) -> bool:
    roles = {ur.role.name for ur in user.user_roles if ur.role is not None}
    return bool(roles.intersection({"Employer", "Administrator"}))


def _serialize_job(job: CareerJob, saved_ids: set[str]) -> JobResponse:
    return JobResponse(
        id=job.id,
        employer_id=job.employer_id,
        company_name=job.company_name,
        title=job.title,
        description=job.description,
        required_skills=job.required_skills,
        qualifications=job.qualifications,
        location=job.location,
        work_mode=job.work_mode,
        employment_type=job.employment_type,
        experience_level=job.experience_level,
        salary_range=job.salary_range,
        accommodations=job.accommodations,
        is_published=job.is_published,
        saved=job.id in saved_ids,
        created_at=job.created_at,
    )


@router.get("/jobs", response_model=list[JobResponse])
def list_jobs(
    search: str | None = Query(default=None),
    location: str | None = Query(default=None),
    work_mode: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JobResponse]:
    stmt = select(CareerJob).where(CareerJob.is_published.is_(True))
    if search:
        pattern = f"%{search}%"
        stmt = stmt.where(
            or_(CareerJob.title.ilike(pattern), CareerJob.company_name.ilike(pattern))
        )
    if location:
        stmt = stmt.where(CareerJob.location.ilike(f"%{location}%"))
    if work_mode:
        stmt = stmt.where(CareerJob.work_mode == work_mode)

    jobs = list(
        db.scalars(stmt.order_by(desc(CareerJob.created_at)).limit(limit).offset(offset)).all()
    )
    saved_ids = set(
        db.scalars(
            select(CareerSavedJob.job_id).where(CareerSavedJob.user_id == current_user.id)
        ).all()
    )
    return [_serialize_job(j, saved_ids) for j in jobs]


@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobResponse:
    job = db.scalars(select(CareerJob).where(CareerJob.id == job_id)).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    saved = (
        db.scalars(
            select(CareerSavedJob).where(
                CareerSavedJob.user_id == current_user.id,
                CareerSavedJob.job_id == job.id,
            )
        ).first()
        is not None
    )
    return _serialize_job(job, {job.id} if saved else set())


@router.post("/jobs", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreateRequest,
    current_user: User = Depends(require_roles("Employer", "Administrator")),
    db: Session = Depends(get_db),
) -> JobResponse:
    job = CareerJob(
        employer_id=current_user.id,
        company_name=payload.company_name.strip(),
        title=payload.title.strip(),
        description=payload.description.strip(),
        required_skills=payload.required_skills,
        qualifications=payload.qualifications,
        location=payload.location.strip(),
        work_mode=payload.work_mode,
        employment_type=payload.employment_type,
        experience_level=payload.experience_level,
        salary_range=payload.salary_range,
        accommodations=payload.accommodations,
        is_published=payload.is_published,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return _serialize_job(job, set())


@router.put("/jobs/{job_id}", response_model=JobResponse)
def update_job(
    job_id: str,
    payload: JobUpdateRequest,
    current_user: User = Depends(require_roles("Employer", "Administrator")),
    db: Session = Depends(get_db),
) -> JobResponse:
    job = db.scalars(select(CareerJob).where(CareerJob.id == job_id)).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.employer_id != current_user.id and "Administrator" not in {
        ur.role.name for ur in current_user.user_roles if ur.role
    }:
        raise HTTPException(status_code=403, detail="Not authorized to edit this job.")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(job, field, val)
    db.commit()
    db.refresh(job)
    return _serialize_job(job, set())


@router.delete("/jobs/{job_id}", response_model=MessageResponse)
def delete_job(
    job_id: str,
    current_user: User = Depends(require_roles("Employer", "Administrator")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    job = db.scalars(select(CareerJob).where(CareerJob.id == job_id)).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.employer_id != current_user.id and "Administrator" not in {
        ur.role.name for ur in current_user.user_roles if ur.role
    }:
        raise HTTPException(status_code=403, detail="Not authorized to delete this job.")
    db.delete(job)
    db.commit()
    return MessageResponse(message="Job deleted.")


@router.get("/internships")
def list_internships(_: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[dict]:
    rows = list(
        db.scalars(
            select(CareerInternship).where(CareerInternship.is_published.is_(True))
        ).all()
    )
    return [
        {
            "id": i.id,
            "company_name": i.company_name,
            "title": i.title,
            "eligibility": i.eligibility,
            "duration": i.duration,
            "skills_required": i.skills_required,
            "stipend": i.stipend,
            "work_mode": i.work_mode,
        }
        for i in rows
    ]


@router.get("/companies")
def list_companies(_: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[dict]:
    rows = list(db.scalars(select(CareerCompany)).all())
    return [
        {
            "id": c.id,
            "name": c.name,
            "industry": c.industry,
            "description": c.description,
            "accessibility_commitments": c.accessibility_commitments,
            "is_verified": c.is_verified,
        }
        for c in rows
    ]


@router.post("/jobs/{job_id}/save", response_model=MessageResponse)
def save_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    job = db.scalars(select(CareerJob).where(CareerJob.id == job_id)).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    existing = db.scalars(
        select(CareerSavedJob).where(
            CareerSavedJob.user_id == current_user.id,
            CareerSavedJob.job_id == job_id,
        )
    ).first()
    if not existing:
        db.add(CareerSavedJob(user_id=current_user.id, job_id=job_id))
        db.commit()
    return MessageResponse(message="Job saved.")


@router.delete("/jobs/{job_id}/save", response_model=MessageResponse)
def unsave_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    saved = db.scalars(
        select(CareerSavedJob).where(
            CareerSavedJob.user_id == current_user.id,
            CareerSavedJob.job_id == job_id,
        )
    ).first()
    if saved:
        db.delete(saved)
        db.commit()
    return MessageResponse(message="Job removed from saved.")


@router.get("/saved-jobs", response_model=list[JobResponse])
def get_saved_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JobResponse]:
    saved_ids = set(
        db.scalars(
            select(CareerSavedJob.job_id).where(CareerSavedJob.user_id == current_user.id)
        ).all()
    )
    if not saved_ids:
        return []
    jobs = list(db.scalars(select(CareerJob).where(CareerJob.id.in_(list(saved_ids)))).all())
    return [_serialize_job(j, saved_ids) for j in jobs]


@router.post("/applications", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def apply_job(
    payload: ApplicationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    job = db.scalars(select(CareerJob).where(CareerJob.id == payload.job_id)).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    app_row = CareerApplication(
        user_id=current_user.id,
        job_id=job.id,
        status="Applied",
        cover_note=payload.cover_note.strip(),
        accommodations=payload.accommodations,
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)
    return ApplicationResponse(
        id=app_row.id,
        user_id=app_row.user_id,
        job_id=app_row.job_id,
        job_title=job.title,
        company_name=job.company_name,
        status=app_row.status,
        cover_note=app_row.cover_note,
        applied_at=app_row.applied_at,
    )


@router.get("/applications", response_model=list[ApplicationResponse])
def list_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ApplicationResponse]:
    rows = list(
        db.scalars(
            select(CareerApplication)
            .where(CareerApplication.user_id == current_user.id)
            .order_by(desc(CareerApplication.applied_at))
        ).all()
    )
    jobs = {j.id: j for j in db.scalars(select(CareerJob)).all()}
    return [
        ApplicationResponse(
            id=r.id,
            user_id=r.user_id,
            job_id=r.job_id,
            job_title=jobs[r.job_id].title if r.job_id in jobs else None,
            company_name=jobs[r.job_id].company_name if r.job_id in jobs else None,
            status=r.status,
            cover_note=r.cover_note,
            applied_at=r.applied_at,
        )
        for r in rows
    ]


@router.put("/applications/{application_id}/status", response_model=ApplicationResponse)
def update_application_status(
    application_id: str,
    payload: ApplicationStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    app_row = db.scalars(
        select(CareerApplication).where(CareerApplication.id == application_id)
    ).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found.")

    # Candidate can withdraw their own application; Employer/Admin can update status on their jobs
    if app_row.user_id == current_user.id and payload.status == "Withdrawn":
        app_row.status = "Withdrawn"
    elif _is_employer_or_admin(current_user):
        app_row.status = payload.status
    else:
        raise HTTPException(status_code=403, detail="Not authorized to update application status.")

    db.commit()
    db.refresh(app_row)
    return ApplicationResponse(
        id=app_row.id,
        user_id=app_row.user_id,
        job_id=app_row.job_id,
        status=app_row.status,
        cover_note=app_row.cover_note,
        applied_at=app_row.applied_at,
    )


@router.get("/resume", response_model=ResumeResponse | None)
def get_resume(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse | None:
    r = db.scalars(select(CareerResume).where(CareerResume.user_id == current_user.id)).first()
    if not r:
        return None
    return ResumeResponse(
        id=r.id,
        full_name=r.full_name,
        email=r.email,
        phone=r.phone,
        summary=r.summary,
        education=r.education,
        skills=r.skills,
        projects=r.projects,
        experience=r.experience,
        accommodations_requested=r.accommodations_requested,
        updated_at=r.updated_at,
    )


@router.post("/resume", response_model=ResumeResponse)
@router.put("/resume", response_model=ResumeResponse)
def upsert_resume(
    payload: ResumeUpsertRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    r = db.scalars(select(CareerResume).where(CareerResume.user_id == current_user.id)).first()
    if not r:
        r = CareerResume(
            user_id=current_user.id,
            full_name=payload.full_name,
            email=payload.email,
        )
        db.add(r)

    r.full_name = payload.full_name
    r.email = payload.email
    r.phone = payload.phone
    r.summary = payload.summary
    r.education = payload.education
    r.skills = payload.skills
    r.projects = payload.projects
    r.experience = payload.experience
    r.accommodations_requested = payload.accommodations_requested
    db.commit()
    db.refresh(r)
    return ResumeResponse(
        id=r.id,
        full_name=r.full_name,
        email=r.email,
        phone=r.phone,
        summary=r.summary,
        education=r.education,
        skills=r.skills,
        projects=r.projects,
        experience=r.experience,
        accommodations_requested=r.accommodations_requested,
        updated_at=r.updated_at,
    )


@router.get("/resume/pdf")
def download_resume_pdf(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    r = db.scalars(select(CareerResume).where(CareerResume.user_id == current_user.id)).first()
    if not r:
        raise HTTPException(status_code=404, detail="Resume not found.")
    content = (
        f"RESUME - {r.full_name}\n"
        f"Email: {r.email}\n"
        f"Phone: {r.phone or 'N/A'}\n\n"
        f"SUMMARY\n{r.summary}\n\n"
        f"SKILLS\n{', '.join(r.skills)}\n"
    )
    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="signbridge-resume.txt"'},
    )


@router.post("/guidance", response_model=GuidanceResponse)
def get_career_guidance(
    payload: GuidanceRequest,
    _: User = Depends(get_current_user),
) -> GuidanceResponse:
    suggestions = [
        f"Highlight 2–3 measurable projects relevant to {payload.target_role}.",
        "Complete ISL Workplace Communication in ISL Academy to strengthen team collaboration.",
        "Practice written & captioned mock interviews using the SignBridge Smart Communication workspace.",
    ]
    if not payload.skills:
        suggestions.insert(
            0, "Add your core technical and soft skills to your resume for tailored matching."
        )
    return GuidanceResponse(
        mode="rule-based-guidance",
        target_role=payload.target_role,
        suggestions=suggestions,
        disclaimer="Basic rule-based guidance (no external AI provider configured). Does not guarantee placement or salary.",
    )


@router.get("/interview/questions")
def get_interview_questions(_: User = Depends(get_current_user)) -> list[dict]:
    return [
        {
            "id": "hr-1",
            "category": "HR",
            "question": "Tell me about a project you are proud of and your role in it.",
        },
        {
            "id": "hr-2",
            "category": "Communication",
            "question": "What communication tools or accommodations help you collaborate best?",
        },
        {
            "id": "tech-1",
            "category": "Technical",
            "question": "How do you debug an issue when an API returns an unexpected error?",
        },
    ]
