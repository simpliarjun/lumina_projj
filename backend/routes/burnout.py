import json
from datetime import datetime
from typing import Any

import numpy as np
from fastapi import APIRouter
from pydantic import BaseModel, Field

from ..ai.burnout_engine import burnout_engine
from ..db import get_db_context

router = APIRouter(prefix="/api/burnout", tags=["burnout"])

class TelemetryLogInput(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    active_session_hours: float = Field(..., ge=0.0, le=24.0)
    context_switch_frequency: float = Field(..., ge=0.0, le=500.0)
    post_22_session_incidence: float = Field(..., ge=0.0, le=8.0)
    weekend_work: int = Field(..., ge=0, le=1)
    consecutive_high_load_days: int = Field(..., ge=0, le=365)
    keystroke_velocity_percentile: float = Field(..., ge=0.0, le=100.0)


def _fetch_and_compute(conn) -> dict[str, Any]:
    """Read telemetry, run inference, return result dict (no DB write)."""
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
    return burnout_engine.compute_shap_attributions(telemetry_matrix)


def _persist_assessment(conn, shap_results: dict[str, Any]) -> None:
    """Write assessment to DB, pruning to 100 rows."""
    cursor = conn.cursor()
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
    cursor.execute(
        "DELETE FROM burnout_assessments WHERE id NOT IN "
        "(SELECT id FROM burnout_assessments ORDER BY id DESC LIMIT 100)"
    )


@router.get("/status")
def get_capacity_load_status():
    """Read-only: return the latest persisted assessment, or compute one on-the-fly
    without persisting it if none exists yet. No write side-effects on GET."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM burnout_assessments ORDER BY id DESC LIMIT 1"
        )
        latest = cursor.fetchone()

        if latest:
            try:
                attributions = json.loads(latest["shap_attributions"])
                recommendations = json.loads(latest["recommendations"])
                risk_score = latest["risk_score"]
                # Rebuild the full trajectory so the UI always gets the spark chart
                cursor.execute("""
                    SELECT active_session_hours, context_switch_frequency, post_22_session_incidence,
                           weekend_work, consecutive_high_load_days, keystroke_velocity_percentile
                    FROM telemetry_logs
                    ORDER BY date DESC LIMIT 14
                """)
                rows = cursor.fetchall()
                data = [list(r) for r in rows]
                while len(data) < 14:
                    data.append([7.0, 18.0, 0.5, 0, 1, 65.0])
                matrix = np.array(data[::-1], dtype=np.float32)
                trajectory = burnout_engine._simulate_14_day_curve(matrix)  # type: ignore[attr-defined]

                return {
                    "risk_score": round(risk_score, 3),
                    "warning_level": latest["warning_level"],
                    "attributions": attributions,
                    "recommendations": recommendations,
                    "natural_language_explanation": latest["natural_language_explanation"],
                    "14_day_trajectory": trajectory,
                    "assessed_at": latest["timestamp"],
                }
            except Exception:
                pass  # Fall through to fresh compute

        # No persisted assessment yet — compute but don't persist on a GET
        result = _fetch_and_compute(conn)
        return result


@router.post("/assess")
def trigger_capacity_assessment():
    """POST: compute a new assessment from current telemetry and persist it.
    Call this when telemetry is updated or the user requests a refresh."""
    with get_db_context() as conn:
        result = _fetch_and_compute(conn)
        _persist_assessment(conn, result)
        return result


@router.get("/telemetry")
def get_telemetry_history():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM telemetry_logs ORDER BY date ASC")
        return [dict(r) for r in cursor.fetchall()]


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
