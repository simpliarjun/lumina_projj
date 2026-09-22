"""
Luminia Sovereign OS — Administrator Control Plane

Admin-only endpoints for user management, audit logs, and system health.
All endpoints require `role == 'admin'`.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from ..core.security import require_admin, log_security_event
from ..core.waf import get_waf_stats
from ..db import get_db_context

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


# ---------------------------------------------------------------------------
# Request Models
# ---------------------------------------------------------------------------

class RoleUpdate(BaseModel):
    role: str = Field(..., pattern="^(admin|user)$")


class MaintenanceToggle(BaseModel):
    enabled: bool


# ---------------------------------------------------------------------------
# User Management
# ---------------------------------------------------------------------------

@router.get("/users")
def list_users(admin: dict = Depends(require_admin)):
    """List all registered users with status and role."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT u.id, u.email, u.role, u.is_active, u.failed_login_attempts,
                   u.locked_until, u.created_at, u.updated_at,
                   p.full_name, p.display_name
            FROM users u
            LEFT JOIN user_profiles p ON u.id = p.user_id
            ORDER BY u.id ASC
        """)
        return [dict(r) for r in cursor.fetchall()]


@router.post("/users/{user_id}/toggle-active")
def toggle_user_active(user_id: int, admin: dict = Depends(require_admin)):
    """Enable or disable a user account."""
    if user_id == admin["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own account.")

    now = datetime.now(timezone.utc).isoformat()
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, is_active FROM users WHERE id = ?", (user_id,))
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")

        new_status = 0 if user["is_active"] else 1
        cursor.execute("UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?", (new_status, now, user_id))

        action = "user_activated" if new_status else "user_deactivated"
        log_security_event(action, admin["user_id"], None, {"target_user_id": user_id}, conn=conn)

        return {"user_id": user_id, "is_active": new_status}


@router.put("/users/{user_id}/role")
def update_user_role(user_id: int, payload: RoleUpdate, admin: dict = Depends(require_admin)):
    """Change a user's role. Cannot demote yourself."""
    if user_id == admin["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot change your own role.")

    now = datetime.now(timezone.utc).isoformat()
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, role FROM users WHERE id = ?", (user_id,))
        target_user = cursor.fetchone()
        if not target_user:
            raise HTTPException(status_code=404, detail="User not found.")

        # Enforce exactly one primary admin invariant
        if payload.role == "admin" and target_user["role"] != "admin":
            cursor.execute("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin' AND is_active = 1")
            if cursor.fetchone()["cnt"] >= 1:
                raise HTTPException(
                    status_code=400,
                    detail="Privilege elevation restricted: exactly one primary administrator account is permitted."
                )

        cursor.execute("UPDATE users SET role = ?, updated_at = ? WHERE id = ?", (payload.role, now, user_id))
        log_security_event("role_change", admin["user_id"], None, {"target_user_id": user_id, "new_role": payload.role}, conn=conn)

        return {"user_id": user_id, "role": payload.role}


# ---------------------------------------------------------------------------
# Audit Logs
# ---------------------------------------------------------------------------

@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    action: str | None = None,
    admin: dict = Depends(require_admin),
):
    """Paginated security audit log viewer."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        query = "SELECT * FROM security_audit_logs WHERE 1=1"
        params: list = []

        if action:
            query += " AND action = ?"
            params.append(action)

        query += " ORDER BY id DESC LIMIT ? OFFSET ?"
        params.extend([limit, offset])

        cursor.execute(query, params)
        rows = [dict(r) for r in cursor.fetchall()]

        cursor.execute("SELECT COUNT(*) as total FROM security_audit_logs")
        total = cursor.fetchone()["total"]

        return {"logs": rows, "total": total, "limit": limit, "offset": offset}


# ---------------------------------------------------------------------------
# System Health & Control
# ---------------------------------------------------------------------------

@router.get("/system-health")
def get_system_health(admin: dict = Depends(require_admin)):
    """Extended system health: DB tables, WAF stats, user counts."""
    waf_stats = get_waf_stats()

    with get_db_context() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT COUNT(*) as cnt FROM users")
        user_count = cursor.fetchone()["cnt"]

        cursor.execute("SELECT COUNT(*) as cnt FROM users WHERE is_active = 1")
        active_users = cursor.fetchone()["cnt"]

        cursor.execute("SELECT COUNT(*) as cnt FROM refresh_tokens WHERE is_revoked = 0")
        active_sessions = cursor.fetchone()["cnt"]

        cursor.execute("SELECT COUNT(*) as cnt FROM security_audit_logs")
        audit_count = cursor.fetchone()["cnt"]

        # Check integrity hash coverage
        integrity_stats = {}
        for table in ("clients", "tasks", "financial_forecasts"):
            cursor.execute(f"SELECT COUNT(*) as total, SUM(CASE WHEN integrity_hash IS NOT NULL THEN 1 ELSE 0 END) as hashed FROM {table}")
            row = cursor.fetchone()
            integrity_stats[table] = {
                "total": row["total"],
                "hashed": row["hashed"] or 0,
            }

        return {
            "users": {"total": user_count, "active": active_users},
            "active_sessions": active_sessions,
            "audit_log_entries": audit_count,
            "waf": waf_stats,
            "integrity_coverage": integrity_stats,
        }


@router.delete("/sessions")
def terminate_all_sessions(admin: dict = Depends(require_admin)):
    """Revoke all active refresh tokens system-wide."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE refresh_tokens SET is_revoked = 1 WHERE is_revoked = 0")
        revoked = cursor.rowcount

    log_security_event("mass_session_revocation", admin["user_id"], None, {"revoked_count": revoked})
    return {"success": True, "revoked_sessions": revoked}


# ---------------------------------------------------------------------------
# System Maintenance Mode
# ---------------------------------------------------------------------------

@router.get("/maintenance")
def get_maintenance_status(admin: dict = Depends(require_admin)):
    """Check current system-wide maintenance mode status."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT value FROM settings WHERE key = 'maintenance_mode'")
        row = cursor.fetchone()
        enabled = (row["value"].lower() == "true") if row else False
        return {"maintenance_mode": enabled}


@router.post("/maintenance")
def set_maintenance_status(payload: MaintenanceToggle, admin: dict = Depends(require_admin)):
    """Toggle system-wide maintenance mode."""
    val_str = "true" if payload.enabled else "false"
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO settings (key, value) VALUES ('maintenance_mode', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
        """, (val_str,))
        action = "maintenance_enabled" if payload.enabled else "maintenance_disabled"
        log_security_event(action, admin["user_id"], None, {"enabled": payload.enabled}, conn=conn)

    return {"success": True, "maintenance_mode": payload.enabled}
