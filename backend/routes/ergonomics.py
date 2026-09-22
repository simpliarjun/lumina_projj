
from fastapi import APIRouter
from pydantic import BaseModel, Field

from ..ai.ergonomics import ergonomic_monitor
from ..db import get_db_context

router = APIRouter(prefix="/api/ergonomics", tags=["ergonomics"])

class FramePayload(BaseModel):
    image_base64: str | None = Field(None, max_length=5000000)


def _is_camera_enabled() -> bool:
    """Read camera_monitoring_active from the settings table."""
    try:
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT value FROM settings WHERE key = 'camera_monitoring_active' LIMIT 1"
            )
            row = cursor.fetchone()
            return str(row["value"]).lower() == "true" if row else False
    except Exception:
        return False


_CAMERA_DISABLED_RESPONSE = {
    "posture_status": "Camera monitoring disabled",
    "tilt_angle_degrees": None,
    "distance_status": "Camera monitoring disabled",
    "blink_rate_bpm": None,
    "ergonomic_score": None,
    "face_detected": False,
    "monitoring_active": False,
    "note": "Enable camera monitoring in Settings > Sovereign Privacy Architecture to activate real-time posture analysis."
}


@router.get("/status")
def get_current_ergonomics():
    """Returns ergonomic telemetry.
    Respects the camera_monitoring_active setting — returns a clear disabled
    state when the user has opted out, rather than fabricated sensor data."""
    if not _is_camera_enabled():
        return _CAMERA_DISABLED_RESPONSE
    return ergonomic_monitor.analyze_frame_data(None)


@router.post("/analyze-frame")
def analyze_frame(payload: FramePayload):
    """Analyze a single frame image for posture and blink metrics.
    Always permitted (the user explicitly submitted a frame), regardless
    of the background monitoring toggle."""
    result = ergonomic_monitor.analyze_frame_data(payload.image_base64)
    return result
