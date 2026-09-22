from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from ..services.trend_radar import trend_radar

router = APIRouter(prefix="/api/trends", tags=["Creator Economy Trend Radar"])

@router.get("")
def list_trends(
    category: Optional[str] = Query(None),
    phase: Optional[str] = Query(None),
    search: Optional[str] = Query(None)
):
    """Lists creator economy trends filtered by taxonomy category or opportunity phase."""
    return trend_radar.list_trends(category=category, phase=phase, search=search)

@router.post("/sync")
def sync_trends():
    """Triggers syndicated feed ingestion from creator economy industry radars."""
    return trend_radar.sync_external_radar()

@router.post("/{trend_id}/brief")
def generate_trend_brief(trend_id: int):
    """Generates an actionable Creator Content Brief and creates a draft idea."""
    try:
        return trend_radar.generate_brief_from_trend(trend_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
