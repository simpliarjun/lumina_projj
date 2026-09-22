import json
from datetime import datetime
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, Field

from ..ai.hybrid_router import hybrid_router
from ..ai.socratic_agent import socratic_agent
from ..ai.task_prioritizer import task_prioritizer
from ..db import get_db_context

router = APIRouter(prefix="/api/socratic", tags=["socratic"])

class BriefRequest(BaseModel):
    project_brief: str | None = Field(None, max_length=50000)
    brief_text: str | None = Field(None, max_length=50000)

class ClarifyRequest(BaseModel):
    brief_text: str | None = Field("", max_length=50000)
    project_brief: str | None = Field("", max_length=50000)
    answers: dict[str, Any] | None = {}

class InjectTasksRequest(BaseModel):
    tasks: list[dict[str, Any]] = Field(..., max_length=100)
    target: str | None = Field("timeline", pattern="^(timeline|inbox)$")
    start_date: str | None = Field(default_factory=lambda: datetime.now().strftime("%Y-%m-%d"), pattern=r"^\d{4}-\d{2}-\d{2}$")

@router.post("/decompose")
@router.post("/analyze")
def decompose_brief(payload: BriefRequest):
    text = payload.project_brief or payload.brief_text or ""
    analysis = hybrid_router.route_query(text, socratic_agent.analyze_and_decompose)
    return analysis

@router.post("/clarify")
def clarify_brief(payload: ClarifyRequest):
    text = payload.project_brief or payload.brief_text or ""
    analysis = hybrid_router.route_query(text, socratic_agent.analyze_and_decompose)
    return {
        "refined_scope": f"Refined with parameters: {', '.join(payload.answers.keys()) if payload.answers else 'Default'}",
        "finalized_tasks": analysis.get("decomposed_tasks", []),
        "clarifications_applied": payload.answers or {}
    }

@router.post("/inject-tasks")
def inject_tasks(payload: InjectTasksRequest):
    created_ids = []
    current_time_slot = 10
    now_iso = datetime.now().isoformat()

    with get_db_context() as conn:
        cursor = conn.cursor()
        for t in payload.tasks:
            start_time = f"{current_time_slot:02d}:00" if payload.target == "timeline" else None
            sched_date = payload.start_date if payload.target == "timeline" else None
            status = "scheduled" if payload.target == "timeline" else "inbox"

            est_h = float(t.get("estimated_hours") or 2.0)
            comp = int(t.get("complexity") or 2)
            rev = float(t.get("revenue") or 150.0)

            p_score = task_prioritizer.compute_priority({
                "estimated_hours": est_h,
                "complexity": comp,
                "revenue": rev
            })

            subtasks_val = t.get("subtasks")
            subtasks_json = json.dumps(subtasks_val if isinstance(subtasks_val, list) else [])

            cursor.execute("""
                INSERT INTO tasks (
                    title, description, category, color, icon, energy_points, is_restorative,
                    client_id, deadline, estimated_hours, actual_hours, complexity, revenue,
                    status, scheduled_date, start_time, duration_minutes, priority_score,
                    subtasks, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                str(t.get("title") or "Project Milestone")[:255],
                str(t.get("description") or "Generated from Socratic Project Scoping")[:5000],
                str(t.get("category") or "Work")[:50],
                str(t.get("color") or "#4AA8FF")[:20],
                "target",
                int(t.get("energy_points") or 2),
                0,
                None,
                None,
                est_h,
                comp,
                rev,
                status,
                sched_date,
                start_time,
                max(int(est_h * 60), 1),
                p_score,
                subtasks_json,
                now_iso,
                now_iso
            ))
            created_ids.append(cursor.lastrowid)
            current_time_slot = (current_time_slot + 2) % 24

    return {"success": True, "created_task_ids": created_ids, "count": len(created_ids)}
