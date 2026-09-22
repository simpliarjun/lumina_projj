from typing import Any, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..services.youtube_engine import youtube_engine
from ..ai.creator_ideator import creator_ideator
from ..services.pricing_engine import pricing_engine
from ..db import get_db_context

router = APIRouter(prefix="/api/creator", tags=["Creator Studio"])

class IngestPayload(BaseModel):
    format: str = "json"  # "json" or "csv"
    data: Optional[list[dict[str, Any]]] = None
    csv_text: Optional[str] = None

class GenerateIdeasPayload(BaseModel):
    topic_seed: Optional[str] = ""
    preferred_format: Optional[str] = None

class CreateIdeaPayload(BaseModel):
    title: str
    format_type: str = "short"
    energy_points: int = 3
    hook_variations: list[dict[str, str]] = []
    title_variations: list[str] = []
    narrative_outline: str = ""
    status: str = "backlog"
    target_date: Optional[str] = None

class UpdateIdeaPayload(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None
    target_date: Optional[str] = None
    energy_points: Optional[int] = None
    narrative_outline: Optional[str] = None

class InjectTimelinePayload(BaseModel):
    target_date: Optional[str] = None

@router.get("/overview")
def get_creator_overview():
    """Returns aggregated channel metrics, cluster breakdown, and retention curves."""
    return youtube_engine.get_channel_overview()

@router.get("/videos")
def list_creator_videos(cluster: Optional[str] = Query(None)):
    """Lists all ingested YouTube videos with metrics and cluster assignments."""
    query = "SELECT * FROM creator_videos WHERE 1=1"
    params = []
    if cluster and cluster.lower() != "all":
        query += " AND cluster_category = ?"
        params.append(cluster)
    query += " ORDER BY published_at DESC"

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        return [dict(r) for r in cursor.fetchall()]

@router.post("/ingest")
def ingest_youtube_telemetry(payload: IngestPayload):
    """Ingests YouTube Studio analytics from JSON or CSV format."""
    try:
        if payload.format.lower() == "csv":
            if not payload.csv_text:
                raise HTTPException(status_code=400, detail="Missing 'csv_text' for CSV format")
            records = youtube_engine.parse_csv_or_json(payload.csv_text, is_json=False)
        else:
            if payload.data is not None:
                records = [youtube_engine._normalize_record(r) for r in payload.data]
            elif payload.csv_text:
                records = youtube_engine.parse_csv_or_json(payload.csv_text, is_json=True)
            else:
                raise HTTPException(status_code=400, detail="Must provide 'data' array or 'csv_text'")

        result = youtube_engine.ingest_videos(records)
        return {"status": "success", "result": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/cluster")
def cluster_videos():
    """Runs k-means clustering across all ingested videos and returns cluster stats."""
    return youtube_engine.cluster_videos()

@router.get("/ideas")
def list_creator_ideas(status: Optional[str] = Query(None)):
    """Lists generated creator ideas and script outlines."""
    query = "SELECT * FROM creator_ideas WHERE 1=1"
    params = []
    if status and status.lower() != "all":
        query += " AND status = ?"
        params.append(status.lower())
    query += " ORDER BY id DESC"

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        ideas = []
        for r in cursor.fetchall():
            d = dict(r)
            import json
            try:
                d["hook_variations"] = json.loads(d["hook_variations"]) if isinstance(d["hook_variations"], str) else d["hook_variations"]
            except Exception:
                d["hook_variations"] = []
            try:
                d["title_variations"] = json.loads(d["title_variations"]) if isinstance(d["title_variations"], str) else d["title_variations"]
            except Exception:
                d["title_variations"] = []
            ideas.append(d)
        return ideas

@router.post("/ideas/generate")
def generate_ideas(payload: GenerateIdeasPayload):
    """Generates cognitive-aware ideas with burnout pacing, hook matrices, and titles."""
    return creator_ideator.generate_ideas(
        topic_seed=payload.topic_seed or "",
        preferred_format=payload.preferred_format
    )

@router.post("/ideas")
def create_idea(payload: CreateIdeaPayload):
    """Manually creates a new content idea."""
    idea_id = creator_ideator.save_idea(
        title=payload.title,
        format_type=payload.format_type,
        energy_points=payload.energy_points,
        hook_variations=payload.hook_variations,
        title_variations=payload.title_variations,
        narrative_outline=payload.narrative_outline,
        status=payload.status,
        target_date=payload.target_date
    )
    return {"status": "created", "idea_id": idea_id}

@router.put("/ideas/{idea_id}")
def update_idea(idea_id: int, payload: UpdateIdeaPayload):
    """Updates an existing idea's status, date, or details."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM creator_ideas WHERE id = ?", (idea_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail=f"Idea {idea_id} not found")

        updates = []
        params = []
        if payload.status is not None:
            updates.append("status = ?")
            params.append(payload.status)
        if payload.title is not None:
            updates.append("title = ?")
            params.append(payload.title)
        if payload.target_date is not None:
            updates.append("target_date = ?")
            params.append(payload.target_date)
        if payload.energy_points is not None:
            updates.append("energy_points = ?")
            params.append(payload.energy_points)
        if payload.narrative_outline is not None:
            updates.append("narrative_outline = ?")
            params.append(payload.narrative_outline)

        if updates:
            params.append(idea_id)
            cursor.execute(f"UPDATE creator_ideas SET {', '.join(updates)} WHERE id = ?", params)

    return {"status": "updated", "idea_id": idea_id}

@router.post("/ideas/{idea_id}/inject-timeline")
def inject_idea_timeline(idea_id: int, payload: InjectTimelinePayload = None):
    """Decomposes an idea into milestones and schedules them in Luminia's tasks table."""
    try:
        target_date = payload.target_date if payload else None
        result = creator_ideator.inject_idea_into_timeline(idea_id, target_date=target_date)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/pricing")
def get_rate_card(niche: Optional[str] = Query("Developer Tools")):
    """Returns algorithmic rate floor card for sponsorship deliverables."""
    return pricing_engine.generate_full_rate_card(niche=niche)

@router.get("/media-kit")
def get_media_kit():
    """Generates verified channel media kit data payload."""
    return pricing_engine.generate_media_kit()
