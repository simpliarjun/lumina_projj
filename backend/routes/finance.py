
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
