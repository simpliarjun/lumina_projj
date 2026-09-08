from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional

from ..ai.tone_guard import emotional_tone_guard

router = APIRouter(prefix="/api/tone", tags=["tone-guard"])

class ToneAnalysisRequest(BaseModel):
    draft_message: Optional[str] = Field(None, max_length=50000)
    text: Optional[str] = Field(None, max_length=50000)
    recipient: Optional[str] = Field(None, max_length=150)
    client_name: Optional[str] = Field("Client", max_length=150)
    target_style: Optional[str] = Field("constructive", max_length=50)

@router.post("/analyze")
def analyze_communication(payload: ToneAnalysisRequest):
    msg = payload.draft_message or payload.text or ""
    client = payload.recipient or payload.client_name or "Client"
    return emotional_tone_guard.analyze_tone(msg, client)

@router.post("/rewrite")
def rewrite_communication(payload: ToneAnalysisRequest):
    msg = payload.draft_message or payload.text or ""
    client = payload.recipient or payload.client_name or "Client"
    res = emotional_tone_guard.analyze_tone(msg, client)
    return {
        "suggested_rewrite": res.get("suggested_rewrite", ""),
        "tone_label": res.get("tone_label", "Constructive"),
        "friction_risk_score": res.get("friction_risk_score", 0.0)
    }
