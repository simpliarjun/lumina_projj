from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Any, Dict

from datetime import datetime
import json
import sqlite3

from ..db import get_db_context
from ..ai.task_prioritizer import task_prioritizer
from ..ai.burnout_engine import burnout_engine

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

ALLOWED_TASK_COLUMNS = {
    "title", "description", "category", "color", "icon",
    "energy_points", "is_restorative", "client_id", "deadline",
    "estimated_hours", "actual_hours", "complexity", "revenue",
    "status", "scheduled_date", "start_time", "duration_minutes",
    "subtasks", "updated_at", "priority_score"
}

class SubtaskItem(BaseModel):
    id: int
    title: str = Field(..., min_length=1, max_length=300)
    completed: bool = False

class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field("", max_length=5000)

    @field_validator("title")
    @classmethod
    def validate_title_non_whitespace(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Task title cannot be empty or whitespace only.")
        return v.strip()

    category: Optional[str] = Field("Work", max_length=50)
    color: Optional[str] = Field("#FF7A65", max_length=20)
    icon: Optional[str] = Field("file-text", max_length=50)
    energy_points: Optional[int] = Field(2, ge=0, le=10)
    is_restorative: Optional[int] = Field(0, ge=0, le=1)
    client_id: Optional[int] = None
    deadline: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$")
    estimated_hours: Optional[float] = Field(1.0, ge=0.0, le=100.0)
    complexity: Optional[int] = Field(2, ge=1, le=5)
    revenue: Optional[float] = Field(0.0, ge=0.0, le=1000000.0)
    status: Optional[str] = Field("scheduled", pattern="^(inbox|scheduled|completed|cancelled)$")
    scheduled_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: Optional[str] = Field(None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    duration_minutes: Optional[int] = Field(30, ge=1, le=1440)
    subtasks: Optional[List[Any]] = []

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)

    @field_validator("title")
    @classmethod
    def validate_title_non_whitespace(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("Task title cannot be empty or whitespace only.")
        return v.strip() if v else v

    category: Optional[str] = Field(None, max_length=50)
    color: Optional[str] = Field(None, max_length=20)
    icon: Optional[str] = Field(None, max_length=50)
    energy_points: Optional[int] = Field(None, ge=0, le=10)
    is_restorative: Optional[int] = Field(None, ge=0, le=1)
    client_id: Optional[int] = None
    deadline: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$")
    estimated_hours: Optional[float] = Field(None, ge=0.0, le=100.0)
    actual_hours: Optional[float] = Field(None, ge=0.0, le=100.0)
    complexity: Optional[int] = Field(None, ge=1, le=5)
    revenue: Optional[float] = Field(None, ge=0.0, le=1000000.0)
    status: Optional[str] = Field(None, pattern="^(inbox|scheduled|completed|cancelled)$")
    scheduled_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: Optional[str] = Field(None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    duration_minutes: Optional[int] = Field(None, ge=1, le=1440)
    subtasks: Optional[List[Any]] = None

class ReplanAction(BaseModel):
    task_id: int
    action: str = Field(..., pattern="^(move_to_inbox|reschedule|delete|complete)$")
    new_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    new_time: Optional[str] = Field(None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")

@router.get("")
def get_tasks(status: Optional[str] = None, date: Optional[str] = None):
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
                subtasks, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            task.title, task.description, task.category, task.color, task.icon,
            task.energy_points, task.is_restorative, task.client_id, task.deadline,
            task.estimated_hours, task.complexity, task.revenue, task.status,
            task.scheduled_date, task.start_time, task.duration_minutes, p_score,
            json.dumps(task.subtasks), now_iso, now_iso
        ))
        task_id = cursor.lastrowid
        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        row = dict(cursor.fetchone())
        row["subtasks"] = json.loads(row["subtasks"]) if row["subtasks"] else []
        return row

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
        if safe_update_data:
            fields = ", ".join([f"{k} = ?" for k in safe_update_data.keys()])
            values = list(safe_update_data.values()) + [task_id]
            cursor.execute(f"UPDATE tasks SET {fields} WHERE id = ?", values)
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
        cursor.execute("SELECT status FROM tasks WHERE id = ?", (task_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Task not found")
        new_status = "scheduled" if row["status"] == "completed" else "completed"
        cursor.execute("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?", (
            new_status, datetime.now().isoformat(), task_id
        ))
        return {"success": True, "task_id": task_id, "status": new_status}

class SubtasksPayload(BaseModel):
    subtasks: List[Dict[str, Any]]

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

        if action == "move_to_inbox":
            cursor.execute("UPDATE tasks SET status = 'inbox', scheduled_date = NULL, start_time = NULL WHERE id = ?", (task_id,))
        elif action == "reschedule":
            new_date = payload.new_date or datetime.now().strftime("%Y-%m-%d")
            new_time = payload.new_time or "10:00"
            cursor.execute("UPDATE tasks SET status = 'scheduled', scheduled_date = ?, start_time = ? WHERE id = ?", (new_date, new_time, task_id))
        elif action == "delete":
            cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        elif action == "complete":
            cursor.execute("UPDATE tasks SET status = 'completed' WHERE id = ?", (task_id,))
        else:
            raise HTTPException(status_code=400, detail="Unknown replan action")

        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        updated_row = cursor.fetchone()
        task_dict = dict(updated_row) if updated_row else {}
        if "subtasks" in task_dict and task_dict["subtasks"]:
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
