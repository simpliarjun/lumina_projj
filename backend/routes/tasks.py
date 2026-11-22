import json
from datetime import datetime, timedelta
from typing import Any

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, field_validator

from ..ai.burnout_engine import burnout_engine
from ..ai.socratic_agent import socratic_agent
from ..ai.task_prioritizer import task_prioritizer
from ..db import get_db_context

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

ALLOWED_TASK_COLUMNS = {
    "title", "description", "category", "color", "icon",
    "energy_points", "is_restorative", "client_id", "deadline",
    "estimated_hours", "actual_hours", "complexity", "revenue",
    "status", "scheduled_date", "start_time", "duration_minutes",
    "subtasks", "updated_at", "priority_score", "recurrence_rule"
}

class SubtaskItem(BaseModel):
    id: int
    title: str = Field(..., min_length=1, max_length=300)
    completed: bool = False

class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field("", max_length=5000)

    @field_validator("title")
    @classmethod
    def validate_title_non_whitespace(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Task title cannot be empty or whitespace only.")
        return v.strip()

    category: str | None = Field("Work", max_length=50)
    color: str | None = Field("#FF7A65", max_length=20)
    icon: str | None = Field("file-text", max_length=50)
    energy_points: int | None = Field(2, ge=0, le=10)
    is_restorative: int | None = Field(0, ge=0, le=1)
    client_id: int | None = None
    deadline: str | None = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$")
    estimated_hours: float | None = Field(1.0, ge=0.0, le=100.0)
    complexity: int | None = Field(2, ge=1, le=5)
    revenue: float | None = Field(0.0, ge=0.0, le=1000000.0)
    status: str | None = Field("scheduled", pattern="^(inbox|scheduled|completed|cancelled)$")
    scheduled_date: str | None = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str | None = Field(None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    duration_minutes: int | None = Field(30, ge=1, le=1440)
    subtasks: list[Any] | None = []
    recurrence_rule: str | None = Field(None, max_length=100)

class TaskUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = Field(None, max_length=5000)

    @field_validator("title")
    @classmethod
    def validate_title_non_whitespace(cls, v: str | None) -> str | None:
        if v is not None and not v.strip():
            raise ValueError("Task title cannot be empty or whitespace only.")
        return v.strip() if v else v

    category: str | None = Field(None, max_length=50)
    color: str | None = Field(None, max_length=20)
    icon: str | None = Field(None, max_length=50)
    energy_points: int | None = Field(None, ge=0, le=10)
    is_restorative: int | None = Field(None, ge=0, le=1)
    client_id: int | None = None
    deadline: str | None = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$")
    estimated_hours: float | None = Field(None, ge=0.0, le=100.0)
    actual_hours: float | None = Field(None, ge=0.0, le=100.0)
    complexity: int | None = Field(None, ge=1, le=5)
    revenue: float | None = Field(None, ge=0.0, le=1000000.0)
    status: str | None = Field(None, pattern="^(inbox|scheduled|completed|cancelled)$")
    scheduled_date: str | None = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str | None = Field(None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    duration_minutes: int | None = Field(None, ge=1, le=1440)
    subtasks: list[Any] | None = None
    recurrence_rule: str | None = Field(None, max_length=100)

class ReplanAction(BaseModel):
    task_id: int
    action: str = Field(..., pattern="^(move_to_inbox|reschedule|delete|complete)$")
    new_date: str | None = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    new_time: str | None = Field(None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")

@router.get("")
def get_tasks(status: str | None = None, date: str | None = None):
    with get_db_context() as conn:
        cursor = conn.cursor()
        query = "SELECT * FROM tasks WHERE 1=1"
        params = []
        if status:
            query += " AND status = ?"
            params.append(status)
        if date:
            query += " AND scheduled_date = ?"
            params.append(date)
        query += " ORDER BY start_time ASC, id ASC"
        cursor.execute(query, params)
        rows = cursor.fetchall()
        tasks = []
        for row in rows:
            d = dict(row)
            stored_h = d.get("integrity_hash")
            if stored_h:
                from ..core.security import verify_integrity
                row_raw = dict(row)
                row_raw.pop("integrity_hash", None)
                row_raw.pop("created_at", None)
                row_raw.pop("updated_at", None)
                if not verify_integrity(row_raw, stored_h):
                    d["tampered"] = True
                    d["integrity_verified"] = False
                else:
                    d["integrity_verified"] = True
            d["subtasks"] = json.loads(d["subtasks"]) if d["subtasks"] else []
            tasks.append(d)
        return tasks

@router.post("")
def create_task(task: TaskCreate):
    p_score = task_prioritizer.compute_priority(task.model_dump())
    now_iso = datetime.now().isoformat()
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO tasks (
                title, description, category, color, icon, energy_points, is_restorative,
                client_id, deadline, estimated_hours, actual_hours, complexity, revenue,
                status, scheduled_date, start_time, duration_minutes, priority_score,
                subtasks, recurrence_rule, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            task.title, task.description, task.category, task.color, task.icon,
            task.energy_points, task.is_restorative, task.client_id, task.deadline,
            task.estimated_hours, task.complexity, task.revenue, task.status,
            task.scheduled_date, task.start_time, task.duration_minutes, p_score,
            json.dumps(task.subtasks), task.recurrence_rule, now_iso, now_iso
        ))
        task_id = cursor.lastrowid
        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        row = dict(cursor.fetchone())
        from ..core.security import sign_row_dict
        h = sign_row_dict(row)
        cursor.execute("UPDATE tasks SET integrity_hash = ? WHERE id = ?", (h, task_id))
        row["integrity_hash"] = h
        row["subtasks"] = json.loads(row["subtasks"]) if row["subtasks"] else []
        return row

def _resign_task(cursor, task_id: int):
    cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
    r = cursor.fetchone()
    if r:
        from ..core.security import sign_row_dict
        h = sign_row_dict(dict(r))
        cursor.execute("UPDATE tasks SET integrity_hash = ? WHERE id = ?", (h, task_id))
        return h
    return None


@router.put("/{task_id}")
def update_task(task_id: int, updates: TaskUpdate):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Task not found")
        existing_dict = dict(existing)
        update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
        if "subtasks" in update_data:
            update_data["subtasks"] = json.dumps(update_data["subtasks"])
        update_data["updated_at"] = datetime.now().isoformat()
        merged = {**existing_dict, **update_data}
        if "subtasks" in merged and isinstance(merged["subtasks"], str):
            merged["subtasks"] = json.loads(merged["subtasks"])
        merged["priority_score"] = task_prioritizer.compute_priority(merged)
        update_data["priority_score"] = merged["priority_score"]

        safe_update_data = {k: v for k, v in update_data.items() if k in ALLOWED_TASK_COLUMNS}
        
        # Recurrence spawning logic
        if safe_update_data.get("status") == "completed" and existing_dict.get("status") != "completed":
            recurrence = safe_update_data.get("recurrence_rule") or existing_dict.get("recurrence_rule")
            if recurrence:
                # Clear recurrence on this instance so it doesn't double-spawn if toggled
                safe_update_data["recurrence_rule"] = None
                
                # Calculate next date
                current_date_str = existing_dict.get("scheduled_date")
                if current_date_str:
                    try:
                        d = datetime.strptime(current_date_str, "%Y-%m-%d")
                        if recurrence == "daily":
                            d += timedelta(days=1)
                        elif recurrence == "weekly":
                            d += timedelta(days=7)
                        elif recurrence == "monthly":
                            d += timedelta(days=30)
                        
                        next_date_str = d.strftime("%Y-%m-%d")
                        now_iso = datetime.now().isoformat()
                        
                        # Reset subtasks to incomplete
                        subtasks_cloned = json.loads(existing_dict["subtasks"]) if existing_dict["subtasks"] else []
                        for st in subtasks_cloned:
                            st["completed"] = False
                            
                        cursor.execute("""
                            INSERT INTO tasks (
                                title, description, category, color, icon, energy_points, is_restorative,
                                client_id, deadline, estimated_hours, actual_hours, complexity, revenue,
                                status, scheduled_date, start_time, duration_minutes, priority_score,
                                subtasks, recurrence_rule, created_at, updated_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, (
                            existing_dict["title"], existing_dict["description"], existing_dict["category"],
                            existing_dict["color"], existing_dict["icon"], existing_dict["energy_points"],
                            existing_dict["is_restorative"], existing_dict["client_id"], existing_dict["deadline"],
                            existing_dict["estimated_hours"], existing_dict["complexity"], existing_dict["revenue"],
                            "scheduled", next_date_str, existing_dict["start_time"], existing_dict["duration_minutes"],
                            existing_dict["priority_score"], json.dumps(subtasks_cloned), recurrence, now_iso, now_iso
                        ))
                        _resign_task(cursor, cursor.lastrowid)
                    except ValueError:
                        pass # Ignore malformed dates

        if safe_update_data:
            fields = ", ".join([f"{k} = ?" for k in safe_update_data])
            values = list(safe_update_data.values()) + [task_id]
            cursor.execute(f"UPDATE tasks SET {fields} WHERE id = ?", values)
        _resign_task(cursor, task_id)
        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        row = dict(cursor.fetchone())
        row["subtasks"] = json.loads(row["subtasks"]) if row["subtasks"] else []
        return row

@router.delete("/{task_id}")
def delete_task(task_id: int):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM tasks WHERE id = ?", (task_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Task not found")
        cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        return {"success": True, "deleted_id": task_id, "status": "deleted"}

@router.post("/{task_id}/toggle")
def toggle_task(task_id: int):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Task not found")
        
        row_dict = dict(row)
        new_status = "scheduled" if row_dict["status"] == "completed" else "completed"
        recurrence = row_dict.get("recurrence_rule")
        
        if new_status == "completed" and recurrence:
            # Clear recurrence on this instance
            cursor.execute("UPDATE tasks SET status = ?, updated_at = ?, recurrence_rule = NULL WHERE id = ?", (
                new_status, datetime.now().isoformat(), task_id
            ))
            _resign_task(cursor, task_id)
            
            # Spawn next task
            current_date_str = row_dict.get("scheduled_date")
            if current_date_str:
                try:
                    d = datetime.strptime(current_date_str, "%Y-%m-%d")
                    if recurrence == "daily":
                        d += timedelta(days=1)
                    elif recurrence == "weekly":
                        d += timedelta(days=7)
                    elif recurrence == "monthly":
                        d += timedelta(days=30)
                    
                    next_date_str = d.strftime("%Y-%m-%d")
                    now_iso = datetime.now().isoformat()
                    
                    subtasks_cloned = json.loads(row_dict["subtasks"]) if row_dict["subtasks"] else []
                    for st in subtasks_cloned:
                        st["completed"] = False
                        
                    cursor.execute("""
                        INSERT INTO tasks (
                            title, description, category, color, icon, energy_points, is_restorative,
                            client_id, deadline, estimated_hours, actual_hours, complexity, revenue,
                            status, scheduled_date, start_time, duration_minutes, priority_score,
                            subtasks, recurrence_rule, created_at, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        row_dict["title"], row_dict["description"], row_dict["category"],
                        row_dict["color"], row_dict["icon"], row_dict["energy_points"],
                        row_dict["is_restorative"], row_dict["client_id"], row_dict["deadline"],
                        row_dict["estimated_hours"], row_dict["complexity"], row_dict["revenue"],
                        "scheduled", next_date_str, row_dict["start_time"], row_dict["duration_minutes"],
                        row_dict["priority_score"], json.dumps(subtasks_cloned), recurrence, now_iso, now_iso
                    ))
                    _resign_task(cursor, cursor.lastrowid)
                except ValueError:
                    pass
        else:
            cursor.execute("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?", (
                new_status, datetime.now().isoformat(), task_id
            ))
            _resign_task(cursor, task_id)
            
        return {"success": True, "task_id": task_id, "status": new_status}

class SubtasksPayload(BaseModel):
    subtasks: list[dict[str, Any]]

@router.post("/{task_id}/subtasks")
def update_task_subtasks(task_id: int, payload: SubtasksPayload):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM tasks WHERE id = ?", (task_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Task not found")
        cursor.execute("UPDATE tasks SET subtasks = ?, updated_at = ? WHERE id = ?", (
            json.dumps(payload.subtasks), datetime.now().isoformat(), task_id
        ))
        _resign_task(cursor, task_id)
        return {"success": True, "task_id": task_id, "subtasks": payload.subtasks}

@router.post("/{task_id}/toggle-subtask")
def toggle_subtask(task_id: int, subtask_id: int = Query(...)):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT subtasks FROM tasks WHERE id = ?", (task_id,))
        res = cursor.fetchone()
        if not res:
            raise HTTPException(status_code=404, detail="Task not found")
        subtasks = json.loads(res["subtasks"]) if res["subtasks"] else []
        for st in subtasks:
            if isinstance(st, dict) and st.get("id") == subtask_id:
                st["completed"] = not bool(st.get("completed", False))
                break
        cursor.execute("UPDATE tasks SET subtasks = ?, updated_at = ? WHERE id = ?", (
            json.dumps(subtasks), datetime.now().isoformat(), task_id
        ))
        _resign_task(cursor, task_id)
        return {"success": True, "subtasks": subtasks}

@router.post("/replan")
def handle_replan(payload: ReplanAction):
    with get_db_context() as conn:
        cursor = conn.cursor()
        task_id = payload.task_id
        action = payload.action

        cursor.execute("SELECT id FROM tasks WHERE id = ?", (task_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Task not found")

        now_iso = datetime.now().isoformat()
        if action == "move_to_inbox":
            cursor.execute("UPDATE tasks SET status = 'inbox', scheduled_date = NULL, start_time = NULL, updated_at = ? WHERE id = ?", (now_iso, task_id))
            _resign_task(cursor, task_id)
        elif action == "reschedule":
            new_date = payload.new_date or datetime.now().strftime("%Y-%m-%d")
            new_time = payload.new_time or "10:00"
            cursor.execute("UPDATE tasks SET status = 'scheduled', scheduled_date = ?, start_time = ?, updated_at = ? WHERE id = ?", (new_date, new_time, now_iso, task_id))
            _resign_task(cursor, task_id)
        elif action == "delete":
            cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        elif action == "complete":
            cursor.execute("UPDATE tasks SET status = 'completed', updated_at = ? WHERE id = ?", (now_iso, task_id))
            _resign_task(cursor, task_id)
        else:
            raise HTTPException(status_code=400, detail="Unknown replan action")

        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        updated_row = cursor.fetchone()
        task_dict = dict(updated_row) if updated_row else {}
        if task_dict.get("subtasks"):
            task_dict["subtasks"] = json.loads(task_dict["subtasks"])
        return {
            "success": True,
            "task_id": task_id,
            "action": action,
            "scheduled_date": task_dict.get("scheduled_date"),
            "status": task_dict.get("status")
        }

@router.post("/prioritize-all")
def run_prioritization():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tasks WHERE status = 'scheduled'")
        tasks = [dict(r) for r in cursor.fetchall()]

        cursor.execute("SELECT * FROM telemetry_logs ORDER BY date DESC LIMIT 14")
        telemetry = [list(r)[2:] for r in cursor.fetchall()]
        import numpy as np
        if len(telemetry) == 14:
            risk_score, _ = burnout_engine.predict(np.array(telemetry[::-1], dtype=np.float32))
        else:
            risk_score = 0.40

        cursor.execute("SELECT value FROM settings WHERE key = 'chronotype'")
        chronotype_row = cursor.fetchone()
        chronotype = chronotype_row["value"] if chronotype_row else "Morning Lark"

        ranked = task_prioritizer.prioritize_and_schedule(tasks, burnout_risk=risk_score, chronotype=chronotype)

        for item in ranked["ranked_tasks"]:
            cursor.execute("UPDATE tasks SET priority_score = ? WHERE id = ?", (item["priority_score"], item["id"]))

        return ranked


# ---------------------------------------------------------------------------
# Consolidated Socratic Project Scoping Routes
# ---------------------------------------------------------------------------

socratic_router = APIRouter(prefix="/api/socratic", tags=["socratic"])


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


@socratic_router.post("/decompose")
@socratic_router.post("/analyze")
def decompose_brief(payload: BriefRequest):
    text = payload.project_brief or payload.brief_text or ""
    analysis = socratic_agent.analyze_and_decompose(text)
    return analysis


@socratic_router.post("/clarify")
def clarify_brief(payload: ClarifyRequest):
    text = payload.project_brief or payload.brief_text or ""
    analysis = socratic_agent.analyze_and_decompose(text)
    return {
        "refined_scope": f"Refined with parameters: {', '.join(payload.answers.keys()) if payload.answers else 'Default'}",
        "finalized_tasks": analysis.get("decomposed_tasks", []),
        "clarifications_applied": payload.answers or {}
    }


@socratic_router.post("/inject-tasks")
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


# Mount /api/tasks and /api/socratic under unified tasks domain router
tasks_domain_router = APIRouter()
tasks_domain_router.include_router(router)
tasks_domain_router.include_router(socratic_router)
router = tasks_domain_router
