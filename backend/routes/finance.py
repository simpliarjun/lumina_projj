
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any
import json

from ..db import get_db_context

router = APIRouter(prefix="/api/finance", tags=["finance"])

class ClientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    company: Optional[str] = Field("", max_length=150)
    email: Optional[str] = Field("", max_length=255, pattern=r"^(|[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)$")
    hourly_rate: Optional[float] = Field(85.0, ge=0.0, le=100000.0)
    importance_score: Optional[float] = Field(0.8, ge=0.0, le=1.0)
    relationship_health_score: Optional[float] = Field(0.85, ge=0.0, le=1.0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Client name cannot be empty or whitespace.")
        return v.strip()

@router.get("/overview")
def get_finance_overview():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM financial_forecasts ORDER BY month ASC")
        forecasts = [dict(r) for r in cursor.fetchall()]

        cursor.execute("SELECT * FROM clients")
        clients_rows = cursor.fetchall()
        clients = []
        total_outstanding = 0.0

        for r in clients_rows:
            d = dict(r)
            d["comms_history"] = json.loads(d["comms_history"]) if d["comms_history"] else []
            try:
                inv_val = float(d.get("outstanding_invoices") or 0.0)
            except (ValueError, TypeError):
                inv_val = 0.0
            total_outstanding += inv_val
            clients.append(d)

        return {
            "monthly_forecasts": forecasts,
            "clients": clients,
            "total_outstanding_invoices": round(total_outstanding, 2),
            "sdg_economic_security_status": "Aligned with SDG 8.8 (Economic Anxiety Mitigation)",
            "currency": "USD"
        }

@router.get("/clients")
def get_clients():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM clients ORDER BY importance_score DESC")
        clients = []
        for r in cursor.fetchall():
            d = dict(r)
            stored_h = d.get("integrity_hash")
            if stored_h:
                from ..core.security import verify_integrity
                raw_dict = dict(r)
                raw_dict.pop("integrity_hash", None)
                raw_dict.pop("created_at", None)
                raw_dict.pop("updated_at", None)
                if not verify_integrity(raw_dict, stored_h):
                    d["tampered"] = True
                    d["integrity_verified"] = False
                else:
                    d["integrity_verified"] = True
            d["comms_history"] = json.loads(d["comms_history"]) if d["comms_history"] else []
            clients.append(d)
        return clients

@router.post("/clients")
def add_client(client: ClientCreate):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO clients (name, company, email, hourly_rate, importance_score, relationship_health_score, total_billed, outstanding_invoices, comms_history)
            VALUES (?, ?, ?, ?, ?, ?, 0.0, 0.0, '[]')
        """, (client.name, client.company, client.email, client.hourly_rate, client.importance_score, client.relationship_health_score))
        c_id = cursor.lastrowid
        cursor.execute("SELECT * FROM clients WHERE id = ?", (c_id,))
        c_row = dict(cursor.fetchone())
        from ..core.security import sign_row_dict
        h = sign_row_dict(c_row)
        cursor.execute("UPDATE clients SET integrity_hash = ? WHERE id = ?", (h, c_id))
        return {"success": True, "client_id": c_id}

@router.delete("/clients/{client_id}")
def delete_client(client_id: int):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM clients WHERE id = ?", (client_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Client not found")
        cursor.execute("UPDATE tasks SET client_id = NULL WHERE client_id = ?", (client_id,))
        cursor.execute("DELETE FROM clients WHERE id = ?", (client_id,))
        return {"success": True, "deleted_id": client_id, "status": "deleted"}


@router.get("/kpis")
def get_actionable_kpis():
    """
    Core Actionable KPIs:
      1. Effective Hourly Rate (EHR) = revenue / actual_hours from completed tasks
      2. Real-Time Revenue Run Rate = current month revenue annualized
      3. Schedule Adherence = completed / scheduled tasks for today and this week
    """
    import datetime as dt
    import calendar

    today = dt.date.today()
    current_month = today.strftime("%Y-%m")
    week_start_date = today - dt.timedelta(days=today.weekday())

    with get_db_context() as conn:
        cursor = conn.cursor()

        # EHR all-time
        cursor.execute(
            "SELECT COALESCE(SUM(revenue),0.0) AS tr, COALESCE(SUM(actual_hours),0.0) AS th"
            " FROM tasks WHERE status='completed' AND revenue IS NOT NULL"
            " AND actual_hours IS NOT NULL AND actual_hours>0"
        )
        r = cursor.fetchone()
        total_revenue = float(r["tr"] or 0.0)
        total_hours   = float(r["th"] or 0.0)
        ehr = round(total_revenue / total_hours, 2) if total_hours > 0 else 0.0

        # EHR this month
        cursor.execute(
            "SELECT COALESCE(SUM(revenue),0.0) AS mr, COALESCE(SUM(actual_hours),0.0) AS mh"
            " FROM tasks WHERE status='completed' AND scheduled_date LIKE ?",
            (current_month + "%",)
        )
        mr = cursor.fetchone()
        month_revenue = float(mr["mr"] or 0.0)
        month_hours   = float(mr["mh"] or 0.0)
        month_ehr     = round(month_revenue / month_hours, 2) if month_hours > 0 else 0.0

        # Revenue run-rate
        cursor.execute(
            "SELECT COALESCE(SUM(revenue),0.0) AS ar FROM tasks"
            " WHERE status='completed' AND scheduled_date LIKE ?",
            (current_month + "%",)
        )
        monthly_actual = float(cursor.fetchone()["ar"] or 0.0)

        cursor.execute(
            "SELECT target_revenue FROM financial_forecasts WHERE month=? LIMIT 1",
            (current_month,)
        )
        fr = cursor.fetchone()
        monthly_target = float(fr["target_revenue"]) if fr else 0.0

        days_elapsed      = today.day
        days_in_month     = calendar.monthrange(today.year, today.month)[1]
        projected_monthly = round(monthly_actual / days_elapsed * days_in_month, 2) if days_elapsed > 0 else 0.0
        annual_run_rate   = round(projected_monthly * 12, 2)
        pace_target       = round(monthly_target * days_elapsed / days_in_month, 2) if monthly_target > 0 else None
        on_track          = (monthly_actual >= pace_target) if pace_target is not None else None

        # Schedule adherence  —  today
        cursor.execute(
            "SELECT COUNT(*) AS total, SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS done"
            " FROM tasks WHERE status IN ('completed','scheduled') AND scheduled_date=?",
            (today.isoformat(),)
        )
        td = cursor.fetchone()
        today_total     = int(td["total"] or 0)
        today_done      = int(td["done"]  or 0)
        today_adherence = round(today_done / today_total * 100, 1) if today_total > 0 else None

        # Schedule adherence  —  this week
        cursor.execute(
            "SELECT COUNT(*) AS total, SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS done"
            " FROM tasks WHERE status IN ('completed','scheduled')"
            " AND scheduled_date>=? AND scheduled_date<=?",
            (week_start_date.isoformat(), today.isoformat())
        )
        wr = cursor.fetchone()
        week_total     = int(wr["total"] or 0)
        week_done      = int(wr["done"]  or 0)
        week_adherence = round(week_done / week_total * 100, 1) if week_total > 0 else None

        return {
            "effective_hourly_rate": {
                "all_time_ehr":       ehr,
                "current_month_ehr":  month_ehr,
                "total_billed_hours": round(total_hours, 2),
                "total_revenue":      round(total_revenue, 2),
                "month_hours":        round(month_hours, 2),
                "month_revenue":      round(month_revenue, 2),
                "currency":           "USD"
            },
            "revenue_run_rate": {
                "current_month":       current_month,
                "monthly_actual":      round(monthly_actual, 2),
                "monthly_target":      round(monthly_target, 2),
                "projected_monthly":   projected_monthly,
                "annual_run_rate":     annual_run_rate,
                "pace_target_to_date": pace_target,
                "days_elapsed":        days_elapsed,
                "days_in_month":       days_in_month,
                "on_track":            on_track,
                "currency":            "USD"
            },
            "schedule_adherence": {
                "today": {
                    "date":          today.isoformat(),
                    "scheduled":     today_total,
                    "completed":     today_done,
                    "adherence_pct": today_adherence
                },
                "this_week": {
                    "week_start":    week_start_date.isoformat(),
                    "scheduled":     week_total,
                    "completed":     week_done,
                    "adherence_pct": week_adherence
                }
            }
        }
