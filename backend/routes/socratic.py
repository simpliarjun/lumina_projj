from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import json

from ..db import get_db
from ..ai.socratic_agent import socratic_agent
from ..ai.task_prioritizer import task_prioritizer

router = APIRouter(prefix="/api/socratic", tags=["socratic"])

class BriefRequest(BaseModel):
    project_brief: str

class InjectTasksRequest(BaseModel):
    tasks: List[Dict[str, Any]]
    target: Optional[str] = "timeline" # "timeline" or "inbox"
    start_date: Optional[str] = "2026-09-04"

@router.post("/decompose")
def decompose_brief(payload: BriefRequest):
    analysis = socratic_agent.analyze_and_decompose(payload.project_brief)
    return analysis

@router.post("/inject-tasks")
def inject_tasks(payload: InjectTasksRequest):
    conn = get_db()
    cursor = conn.cursor()
    created_ids = []
    
    current_time_slot = 10 # 10:00 AM
    now_iso = datetime.now().isoformat()
    
    for t in payload.tasks:
        start_time = f"{current_time_slot:02d}:00" if payload.target == "timeline" else None
        sched_date = payload.start_date if payload.target == "timeline" else None
        status = "scheduled" if payload.target == "timeline" else "inbox"
        
        p_score = task_prioritizer.compute_priority({
            "estimated_hours": t.get("estimated_hours", 2.0),
            "complexity": t.get("complexity", 2),
            "revenue": t.get("revenue", 150.0)
        })

        cursor.execute("""
            INSERT INTO tasks (
                title, description, category, color, icon, energy_points, is_restorative,
                client_id, deadline, estimated_hours, actual_hours, complexity, revenue,
                status, scheduled_date, start_time, duration_minutes, priority_score,
                subtasks, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            t.get("title", "Project Milestone"),
            t.get("description", "Generated from Socratic Project Scoping"),
            t.get("category", "Work"),
            t.get("color", "#4AA8FF"),
            "target",
            t.get("energy_points", 2),
            0,
            None,
            None,
            t.get("estimated_hours", 2.0),
            t.get("complexity", 2),
            t.get("revenue", 150.0),
            status,
            sched_date,
            start_time,
            int(t.get("estimated_hours", 2.0) * 60),
            p_score,
            json.dumps(t.get("subtasks", [])),
            now_iso,
            now_iso
        ))
        created_ids.append(cursor.lastrowid)
        current_time_slot = (current_time_slot + 2) % 24

    conn.commit()
    conn.close()
    return {"success": True, "created_task_ids": created_ids, "count": len(created_ids)}
