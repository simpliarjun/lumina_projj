
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict, Any
import re

from ..db import get_db_context

router = APIRouter(prefix="/api/settings", tags=["settings"])

class SettingsUpdate(BaseModel):
    settings: Dict[str, str]

@router.get("")
def get_all_settings():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT key, value FROM settings")
        rows = cursor.fetchall()
        return {r["key"]: r["value"] for r in rows}

@router.put("")
@router.post("")
def update_settings(payload: Dict[str, Any]):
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
