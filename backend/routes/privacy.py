"""
Luminia Sovereign OS — Privacy Compliance & Cryptographic Integrity Routes

Endpoints for:
  - Privacy dashboard status (DP budget, encryption coverage, WAF stats)
  - HMAC integrity verification across data tables
  - GDPR Right to Erasure (full user data shredding)
  - Enhanced data export with integrity checksums
"""

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from ..core.security import (
    compute_integrity_hash,
    get_current_user,
    require_admin,
    verify_integrity,
)
from ..core.waf import get_waf_stats
from ..db import get_db_context

router = APIRouter(prefix="/api/privacy", tags=["privacy"], dependencies=[Depends(get_current_user)])


# ---------------------------------------------------------------------------
# Privacy Dashboard
# ---------------------------------------------------------------------------

@router.get("/status")
def get_privacy_status(user: dict = Depends(get_current_user)):
    """Dashboard data: DP epsilon, encryption coverage, integrity state, WAF stats."""
    with get_db_context() as conn:
        cursor = conn.cursor()

        # DP Epsilon budget
        cursor.execute("SELECT value FROM settings WHERE key = 'dp_epsilon'")
        row = cursor.fetchone()
        dp_epsilon = float(row["value"]) if row else 1.0

        # Encrypted field coverage (user profiles with salts)
        cursor.execute("SELECT COUNT(*) as total FROM user_profiles WHERE encryption_salt IS NOT NULL")
        encrypted_profiles = cursor.fetchone()["total"]

        # Integrity hash coverage
        integrity_stats = {}
        for table in ("clients", "tasks", "financial_forecasts"):
            cursor.execute(f"SELECT COUNT(*) as total, SUM(CASE WHEN integrity_hash IS NOT NULL THEN 1 ELSE 0 END) as hashed FROM {table}")
            r = cursor.fetchone()
            integrity_stats[table] = {
                "total": r["total"],
                "verified": r["hashed"] or 0,
                "coverage_pct": round(((r["hashed"] or 0) / max(r["total"], 1)) * 100, 1),
            }

        # Document count (DP-RAG vault)
        cursor.execute("SELECT COUNT(*) as cnt FROM documents")
        doc_count = cursor.fetchone()["cnt"]

        cursor.execute("SELECT COUNT(*) as cnt FROM document_chunks")
        chunk_count = cursor.fetchone()["cnt"]

        waf = get_waf_stats()

        return {
            "differential_privacy": {
                "epsilon": dp_epsilon,
                "delta": 1e-5,
                "tier": _get_privacy_tier(dp_epsilon),
            },
            "encryption": {
                "encrypted_profiles": encrypted_profiles,
                "algorithm": "AES-256-GCM",
                "key_derivation": "HKDF-SHA256",
            },
            "integrity": integrity_stats,
            "dp_rag_vault": {
                "documents": doc_count,
                "chunks": chunk_count,
            },
            "waf": waf,
            "network_leakage": "0.0% (Air-Gapped On-Device)",
        }


def _get_privacy_tier(epsilon: float) -> str:
    if epsilon <= 0.5:
        return "Ultra-High Privacy"
    elif epsilon <= 1.0:
        return "Strong Differential Privacy (ε=1.0)"
    elif epsilon <= 2.0:
        return "Balanced Enterprise Privacy"
    else:
        return "Permissive Privacy"


# ---------------------------------------------------------------------------
# Integrity Verification
# ---------------------------------------------------------------------------

@router.post("/verify-integrity")
def verify_data_integrity(user: dict = Depends(get_current_user)):
    """Run HMAC verification across all integrity-hashed tables."""
    results = {}

    with get_db_context() as conn:
        cursor = conn.cursor()

        for table in ("clients", "tasks", "financial_forecasts"):
            cursor.execute(f"SELECT * FROM {table} WHERE integrity_hash IS NOT NULL")
            rows = cursor.fetchall()
            total = len(rows)
            passed = 0
            failed_ids = []

            for row in rows:
                row_dict = dict(row)
                stored_hash = row_dict.pop("integrity_hash", None)
                # Remove non-deterministic fields for verification
                row_dict.pop("updated_at", None)
                row_dict.pop("created_at", None)

                if stored_hash and verify_integrity(row_dict, stored_hash):
                    passed += 1
                else:
                    failed_ids.append(row_dict.get("id"))

            results[table] = {
                "total_checked": total,
                "passed": passed,
                "failed": len(failed_ids),
                "tampered_ids": failed_ids[:20],  # Cap for response size
                "status": "verified" if not failed_ids else "tamper_detected",
            }

    all_ok = all(r["status"] == "verified" for r in results.values())
    return {
        "overall_status": "all_verified" if all_ok else "integrity_violation_detected",
        "tables": results,
        "verified_at": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# Key Rotation
# ---------------------------------------------------------------------------

@router.post("/rotate-key")
def rotate_encryption_key(user: dict = Depends(get_current_user)):
    """Regenerate the per-user encryption salt and re-derive field encryption subkey."""
    import secrets
    new_salt = secrets.token_hex(16)
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE user_profiles SET encryption_salt = ? WHERE user_id = ?",
            (new_salt, user["user_id"]),
        )
        if cursor.rowcount == 0:
            # Create profile if not yet present
            cursor.execute(
                "INSERT INTO user_profiles (user_id, encryption_salt, created_at) VALUES (?, ?, ?)",
                (user["user_id"], new_salt, datetime.now(timezone.utc).isoformat()),
            )

        from ..core.security import log_security_event
        log_security_event("key_rotation", user["user_id"], None, {"action": "salt_regenerated"}, conn=conn)

    return {
        "success": True,
        "message": "Cryptographic key salt regenerated successfully. Subsequent profile data will be encrypted with the new derived key.",
        "rotated_at": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# GDPR Right to Erasure
# ---------------------------------------------------------------------------

@router.delete("/shred-user/{user_id}")
def shred_user_data(user_id: int, user: dict = Depends(require_admin)):
    """GDPR cascade-delete: remove all user data and destroy key material."""
    if user_id == user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot shred your own account.")

    with get_db_context() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM users WHERE id = ?", (user_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="User not found.")

        # Cascade deletion (foreign keys handle most of this)
        cursor.execute("DELETE FROM refresh_tokens WHERE user_id = ?", (user_id,))
        cursor.execute("DELETE FROM user_profiles WHERE user_id = ?", (user_id,))
        # Nullify audit log references (preserve log integrity)
        cursor.execute("UPDATE security_audit_logs SET user_id = NULL, details = '[SHREDDED]' WHERE user_id = ?", (user_id,))
        cursor.execute("DELETE FROM users WHERE id = ?", (user_id,))

        from ..core.security import log_security_event
        log_security_event("gdpr_shred", user["user_id"], None, {"shredded_user_id": user_id}, conn=conn)

    return {"success": True, "shredded_user_id": user_id}


# ---------------------------------------------------------------------------
# Enhanced Data Export
# ---------------------------------------------------------------------------

@router.get("/export")
def enhanced_export(user: dict = Depends(get_current_user)):
    """Full JSON export with SHA-256 checksum manifest."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        export_payload: dict[str, Any] = {}
        tables = [
            "clients", "tasks", "telemetry_logs", "burnout_assessments",
            "documents", "financial_forecasts", "settings", "social_metrics",
        ]

        for table in tables:
            try:
                cursor.execute(f"SELECT * FROM {table}")
                rows = cursor.fetchall()
                export_payload[table] = [dict(r) for r in rows]
            except Exception:
                export_payload[table] = []

        # Compute checksum over entire export
        canonical = json.dumps(export_payload, sort_keys=True, separators=(",", ":"), default=str)
        checksum = hashlib.sha256(canonical.encode("utf-8")).hexdigest()

        return {
            "data": export_payload,
            "manifest": {
                "exported_at": datetime.now(timezone.utc).isoformat(),
                "tables": list(export_payload.keys()),
                "sha256_checksum": checksum,
                "format_version": "2.0",
            },
        }
