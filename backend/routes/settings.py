
import re
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from ..db import get_db_context

router = APIRouter(prefix="/api/settings", tags=["settings"])

class SettingsUpdate(BaseModel):
    settings: dict[str, str]

@router.get("")
def get_all_settings():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT key, value FROM settings")
        rows = cursor.fetchall()
        return {r["key"]: r["value"] for r in rows}

@router.put("")
@router.post("")
def update_settings(payload: dict[str, Any]):
    items = payload.get("settings", payload) if isinstance(payload.get("settings"), dict) else payload
    if not isinstance(items, dict):
        return {}

    KEY_PATTERN = re.compile(r"^[a-zA-Z0-9_\-\.]{1,64}$")

    with get_db_context() as conn:
        cursor = conn.cursor()
        for k, v in list(items.items())[:50]:
            if k == "settings":
                continue
            safe_key = str(k)[:64].strip()
            safe_val = str(v)[:5000]
            if safe_key and KEY_PATTERN.match(safe_key):
                cursor.execute("""
                    INSERT INTO settings (key, value) VALUES (?, ?)
                    ON CONFLICT(key) DO UPDATE SET value = excluded.value
                """, (safe_key, safe_val))

        cursor.execute("SELECT key, value FROM settings")
        rows = cursor.fetchall()
        return {r["key"]: r["value"] for r in rows}

@router.get("/export")
def export_data():
    with get_db_context() as conn:
        cursor = conn.cursor()
        export_payload = {}
        tables = ["clients", "tasks", "telemetry_logs", "burnout_assessments", "documents", "financial_forecasts", "settings"]
        for table in tables:
            cursor.execute(f"SELECT * FROM {table}")
            rows = cursor.fetchall()
            export_payload[table] = [dict(r) for r in rows]
        return export_payload

@router.post("/import")
def import_data(payload: dict[str, Any]):
    with get_db_context() as conn:
        cursor = conn.cursor()
        # For safety, we only import tables that exist and we clear the old data first.
        # A more sophisticated import would merge, but this is a full overwrite.
        tables = ["clients", "tasks", "telemetry_logs", "burnout_assessments", "documents", "financial_forecasts", "settings"]
        
        for table in tables:
            if table in payload and isinstance(payload[table], list):
                cursor.execute(f"DELETE FROM {table}")
                rows = payload[table]
                if not rows: continue
                
                columns = list(rows[0].keys())
                placeholders = ", ".join(["?"] * len(columns))
                col_names = ", ".join(columns)
                
                insert_data = []
                for row in rows:
                    insert_data.append(tuple(row.get(col) for col in columns))
                
                try:
                    cursor.executemany(f"INSERT INTO {table} ({col_names}) VALUES ({placeholders})", insert_data)
                except Exception as e:
                    import logging
                    logging.getLogger("luminia").error(f"Error importing {table}: {e}")
                    
        return {"success": True, "message": "Data imported successfully"}
