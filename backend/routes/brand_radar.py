from typing import Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..services.brand_matcher import brand_matcher
from ..db import get_db_context

router = APIRouter(prefix="/api/brands", tags=["Brand Collaboration Radar"])

class CreateCampaignPayload(BaseModel):
    brand_name: str
    campaign_title: str
    campaign_type: str = "sponsorship"
    budget_range: str = "$3,000 - $5,000"
    deliverables_description: str
    niche: str = "Developer Tools"
    deadline: Optional[str] = None
    brand_logo: Optional[str] = ""

class UpdateStatusPayload(BaseModel):
    outreach_status: str

@router.get("/campaigns")
def list_brand_campaigns(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None)
):
    """Lists brand collaboration campaigns ordered by niche alignment match score."""
    return brand_matcher.list_campaigns(status=status, category=category)

@router.post("/campaigns")
def create_brand_campaign(payload: CreateCampaignPayload):
    """Creates a new brand campaign opportunity with automatic niche compatibility calculation."""
    match_score = brand_matcher.calculate_niche_alignment(
        campaign_niche=payload.niche,
        campaign_description=payload.deliverables_description
    )

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO brand_campaigns (
                brand_name, brand_logo, campaign_title, campaign_type,
                budget_range, deliverables_description, niche, deadline,
                outreach_status, match_score, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            payload.brand_name, payload.brand_logo or "", payload.campaign_title,
            payload.campaign_type, payload.budget_range, payload.deliverables_description,
            payload.niche, payload.deadline, "open", match_score, datetime.now().isoformat()
        ))
        campaign_id = cursor.lastrowid

    return {
        "status": "created",
        "campaign_id": campaign_id,
        "match_score": match_score
    }

@router.put("/campaigns/{campaign_id}/status")
def update_campaign_crm_status(campaign_id: int, payload: UpdateStatusPayload):
    """
    Updates CRM pipeline stage.
    When set to 'contracted', automatically provisions client and milestone tasks.
    """
    try:
        return brand_matcher.update_campaign_status(campaign_id, payload.outreach_status)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/campaigns/{campaign_id}/pitch")
def generate_pitch(campaign_id: int):
    """Generates an assertive, boundary-preserving brand outreach pitch analyzed by Tone Guard."""
    try:
        return brand_matcher.generate_pitch_copy(campaign_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
