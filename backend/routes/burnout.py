from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import numpy as np
import json
from datetime import datetime

from ..db import get_db_context
from ..ai.burnout_engine import burnout_engine

router = APIRouter(prefix="/api/burnout", tags=["burnout"])

class TelemetryLogInput(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    active_session_hours: float = Field(..., ge=0.0, le=24.0)
    context_switch_frequency: float = Field(..., ge=0.0, le=500.0)
    post_22_session_incidence: float = Field(..., ge=0.0, le=8.0)
    weekend_work: int = Field(..., ge=0, le=1)
    consecutive_high_load_days: int = Field(..., ge=0, le=365)
    keystroke_velocity_percentile: float = Field(..., ge=0.0, le=100.0)

@router.get("/status")
def get_burnout_status():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT active_session_hours, context_switch_frequency, post_22_session_incidence,
                   weekend_work, consecutive_high_load_days, keystroke_velocity_percentile
            FROM telemetry_logs
            ORDER BY date DESC
            LIMIT 14
        """)
        rows = cursor.fetchall()

        if len(rows) < 14:
            data = [list(r) for r in rows]
            while len(data) < 14:
                data.append([7.0, 18.0, 0.5, 0, 1, 65.0])
        else:
            data = [list(r) for r in rows]

        telemetry_matrix = np.array(data[::-1], dtype=np.float32)
        shap_results = burnout_engine.compute_shap_attributions(telemetry_matrix)

        cursor.execute("""
            INSERT INTO burnout_assessments (
                timestamp, risk_score, warning_level, shap_attributions,
                natural_language_explanation, recommendations
            ) VALUES (?, ?, ?, ?, ?, ?)
        """, (
            datetime.now().isoformat(),
            shap_results["risk_score"],
            shap_results["warning_level"],
            json.dumps(shap_results["attributions"]),
            shap_results["natural_language_explanation"],
            json.dumps(shap_results["recommendations"])
        ))
        cursor.execute("DELETE FROM burnout_assessments WHERE id NOT IN (SELECT id FROM burnout_assessments ORDER BY id DESC LIMIT 100)")
        return shap_results

@router.get("/telemetry")
def get_telemetry_history():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM telemetry_logs ORDER BY date ASC")
        rows = [dict(r) for r in cursor.fetchall()]
        return rows

@router.post("/log-session")
@router.post("/telemetry")
def log_session_telemetry(payload: TelemetryLogInput):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO telemetry_logs (
                date, active_session_hours, context_switch_frequency, post_22_session_incidence,
                weekend_work, consecutive_high_load_days, keystroke_velocity_percentile
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            payload.date, payload.active_session_hours, payload.context_switch_frequency,
            payload.post_22_session_incidence, payload.weekend_work,
            payload.consecutive_high_load_days, payload.keystroke_velocity_percentile
        ))
        return {"success": True, "status": "logged", "logged_date": payload.date}

@router.get("/benchmarks")
def get_model_benchmarks():
    return burnout_engine.get_benchmarks()
