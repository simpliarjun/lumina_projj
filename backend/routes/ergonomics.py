from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional

from ..ai.ergonomics import ergonomic_monitor

router = APIRouter(prefix="/api/ergonomics", tags=["ergonomics"])

class FramePayload(BaseModel):
    image_base64: Optional[str] = Field(None, max_length=5000000)

@router.post("/analyze-frame")
def analyze_frame(payload: FramePayload):
    result = ergonomic_monitor.analyze_frame_data(payload.image_base64)
    return result

@router.get("/status")
def get_current_ergonomics():
    return ergonomic_monitor.analyze_frame_data(None)
