from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict, Any

from ..db import get_db

router = APIRouter(prefix="/api/settings", tags=["settings"])

class SettingsUpdate(BaseModel):
    settings: Dict[str, str]

@router.get("")
def get_all_settings():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT key, value FROM settings")
    rows = cursor.fetchall()
    conn.close()
    return {r["key"]: r["value"] for r in rows}

@router.put("")
@router.post("")
def update_settings(payload: Dict[str, Any]):
    conn = get_db()
    cursor = conn.cursor()
    items = payload.get("settings", payload) if isinstance(payload.get("settings"), dict) else payload
    for k, v in items.items():
        if k == "settings":
            continue
        cursor.execute("""
            INSERT INTO settings (key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
        """, (k, str(v)))
    conn.commit()
    
    cursor.execute("SELECT key, value FROM settings")
    rows = cursor.fetchall()
    conn.close()
    return {r["key"]: r["value"] for r in rows}
