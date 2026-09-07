from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

from ..ai.tone_guard import emotional_tone_guard

router = APIRouter(prefix="/api/tone", tags=["tone-guard"])

class ToneAnalysisRequest(BaseModel):
    draft_message: str
    client_name: Optional[str] = "Client"

@router.post("/analyze")
def analyze_communication(payload: ToneAnalysisRequest):
    return emotional_tone_guard.analyze_tone(payload.draft_message, payload.client_name)
