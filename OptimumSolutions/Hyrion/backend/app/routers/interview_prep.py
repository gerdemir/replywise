"""
Interview Prep Router — endpoints for generating and retrieving interview prep questions.
"""
from __future__ import annotations

import uuid
import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.utils.deps import get_db, get_current_user
from app.models import User, ApplicationSnapshot, UserProfile
from app.services import interview_prep as prep_service
from app.services.resume import list_resumes

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/prep", tags=["Interview Prep"])


class PrepGenerateRequest(BaseModel):
    mode: str  # text_practice | phone_screening | hiring_manager | technical
    resume_id: str | None = None


# ─────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────

@router.get("/applications")
async def list_prep_applications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns all of the user's saved job applications (ApplicationSnapshots)
    for use in the Interview Prep section.
    """
    result = await db.execute(
        select(ApplicationSnapshot)
        .where(ApplicationSnapshot.user_id == current_user.id)
        .order_by(ApplicationSnapshot.applied_at.desc())
    )
    snapshots = result.scalars().all()

    items = []
    for snap in snapshots:
        items.append({
            "id": str(snap.id),
            "job_title": snap.job_title,
            "company_name": snap.company_name,
            "job_location": snap.job_location,
            "application_status": snap.application_status,
            "applied_at": snap.applied_at.isoformat() if snap.applied_at else None,
            "match_score": float(snap.match_score) if snap.match_score is not None else None,
            "interview_probability": float(snap.interview_probability) if snap.interview_probability is not None else None,
            "structured_skills": snap.structured_skills or [],
            "jd_preview": snap.jd_preview,
        })

    return {"items": items, "total": len(items)}


@router.post("/{snapshot_id}/generate")
async def generate_questions(
    snapshot_id: uuid.UUID,
    req: PrepGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate interview questions for a specific job application and mode.
    
    Modes:
    - text_practice: Behavioral, role-specific, resume-based + follow-ups
    - phone_screening: Recruiter HR call simulation
    - hiring_manager: Strategic deep-dive interview
    - technical: Tech-stack specific questions
    """
    # 1. Fetch and verify ownership of the snapshot
    result = await db.execute(
        select(ApplicationSnapshot).where(
            ApplicationSnapshot.id == snapshot_id,
            ApplicationSnapshot.user_id == current_user.id,
        )
    )
    snap = result.scalar_one_or_none()
    if not snap:
        raise HTTPException(status_code=404, detail="Application not found")

    # 2. Fetch resume text (optional)
    resume_text = ""
    try:
        resumes = await list_resumes(current_user.id, db)
        if resumes:
            # Use specified resume or latest
            if req.resume_id:
                target = next((r for r in resumes if str(r.id) == req.resume_id), resumes[0])
            else:
                target = resumes[0]
            resume_text = getattr(target, "parsed_text", "") or ""
    except Exception as e:
        logger.warning(f"Could not load resume for prep generation: {e}")

    # 3. Fetch user profile (optional)
    profile_data: dict | None = None
    try:
        profile = await db.scalar(select(UserProfile).where(UserProfile.user_id == current_user.id))
        if profile:
            profile_data = {
                "skills": profile.skills or [],
                "work_experience": profile.work_experience or [],
                "education": profile.education or [],
                "projects": profile.projects or [],
                "professional_summary": profile.professional_summary,
            }
    except Exception as e:
        logger.warning(f"Could not load profile for prep generation: {e}")

    # 4. Generate questions
    try:
        result_data = await prep_service.generate_prep_questions(
            mode=req.mode,
            job_title=snap.job_title,
            company_name=snap.company_name,
            job_description=snap.raw_job_description or snap.jd_preview or "",
            structured_skills=snap.structured_skills or [],
            resume_text=resume_text,
            profile_data=profile_data,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Question generation failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate questions. Please try again.")

    return {
        "snapshot_id": str(snapshot_id),
        "job_title": snap.job_title,
        "company_name": snap.company_name,
        **result_data,
    }
