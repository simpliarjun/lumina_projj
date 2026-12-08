"""
Luminia Sovereign OS — Security & Cryptography Core

Provides:
  - Argon2id password hashing
  - JWT access/refresh token lifecycle with Refresh Token Rotation (RTR)
  - AES-256-GCM field-level encryption with HKDF key derivation
  - HMAC-SHA256 data integrity verification
  - Hash-chained security audit logging
  - FastAPI dependency injection for authenticated routes
"""

import hashlib
import hmac
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from fastapi import Cookie, Depends, HTTPException, Request
from passlib.hash import argon2

from .config import settings
from ..db import get_db_context

# ---------------------------------------------------------------------------
# Configuration (sourced from typed Settings + .env, with safe local defaults)
# ---------------------------------------------------------------------------

JWT_SECRET = os.getenv("LUMINA_JWT_SECRET") or os.getenv("LUMINIA_JWT_SECRET") or settings.jwt_secret
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_TTL_MINUTES = int(
    os.getenv("LUMINA_JWT_ACCESS_TTL_MINUTES")
    or os.getenv("LUMINIA_JWT_ACCESS_TTL_MINUTES")
    or settings.jwt_access_ttl_minutes
)
REFRESH_TOKEN_TTL_DAYS = int(
    os.getenv("LUMINA_JWT_REFRESH_TTL_DAYS")
    or os.getenv("LUMINIA_JWT_REFRESH_TTL_DAYS")
    or settings.jwt_refresh_ttl_days
)

MASTER_SECRET = os.getenv("LUMINA_MASTER_SECRET") or os.getenv("LUMINIA_MASTER_SECRET") or settings.master_secret
HMAC_KEY = MASTER_SECRET.encode("utf-8")

# ---------------------------------------------------------------------------
# Password Hashing (Argon2id)
# ---------------------------------------------------------------------------

def hash_password(plain: str) -> str:
    """One-way hash a plaintext password using Argon2id."""
    return argon2.using(rounds=4, memory_cost=65536).hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a plaintext password against an Argon2id hash."""
    try:
        return argon2.verify(plain, hashed)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# JWT Token Management
# ---------------------------------------------------------------------------

def create_access_token(user_id: int, role: str) -> str:
    """Issue a short-lived JWT access token (default 15 min)."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(minutes=ACCESS_TOKEN_TTL_MINUTES),
        "jti": str(uuid.uuid4()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: int, family_id: str | None = None) -> tuple[str, str, str]:
    """Issue a long-lived refresh token (default 7 days).

    Returns (token_string, jti, family_id).
    If family_id is None a new family is started.
    """
    now = datetime.now(timezone.utc)
    jti = str(uuid.uuid4())
    fid = family_id or str(uuid.uuid4())
    expires = now + timedelta(days=REFRESH_TOKEN_TTL_DAYS)
    payload = {
        "sub": str(user_id),
        "type": "refresh",
        "jti": jti,
        "fid": fid,
        "iat": now,
        "exp": expires,
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token, jti, fid


def decode_token(token: str) -> dict:
    """Decode and validate a JWT. Raises HTTPException on failure."""
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token.")


# ---------------------------------------------------------------------------
# FastAPI Dependency — Current Authenticated User
# ---------------------------------------------------------------------------

def _extract_token(request: Request) -> str | None:
    """Extract JWT from Authorization header or cookie."""
    # 1. Bearer header
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:]
    # 2. HttpOnly cookie
    return request.cookies.get("luminia_access_token")


def get_current_user(request: Request) -> dict:
    """FastAPI dependency: decode token and return user dict.

    Returns {"user_id": int, "role": str}.
    """
    token = _extract_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required.")
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type.")
    return {"user_id": int(payload["sub"]), "role": payload.get("role", "user")}


def require_admin(user: dict = Depends(get_current_user)) -> dict:
    """FastAPI dependency: ensure the caller has admin role."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Administrator privileges required.")
    return user


# ---------------------------------------------------------------------------
# AES-256-GCM Field-Level Encryption
# ---------------------------------------------------------------------------

def _derive_key(user_salt: str) -> bytes:
    """Derive a 256-bit AES key from master secret + per-user salt via HKDF."""
    salt_bytes = bytes.fromhex(user_salt) if user_salt else b"default-salt"
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt_bytes,
        info=b"luminia-fle-v1",
    )
    return hkdf.derive(MASTER_SECRET.encode("utf-8"))


def encrypt_field(plaintext: str, user_salt: str) -> str:
    """Encrypt a plaintext string using AES-256-GCM.

    Returns a hex-encoded string: nonce_hex + ':' + ciphertext_hex
    """
    key = _derive_key(user_salt)
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)  # 96-bit nonce
    ct = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), None)
    return nonce.hex() + ":" + ct.hex()


def decrypt_field(encrypted: str, user_salt: str) -> str:
    """Decrypt an AES-256-GCM encrypted field.

    Expects format: nonce_hex:ciphertext_hex
    """
    key = _derive_key(user_salt)
    aesgcm = AESGCM(key)
    parts = encrypted.split(":", 1)
    if len(parts) != 2:
        raise ValueError("Invalid encrypted field format.")
    nonce = bytes.fromhex(parts[0])
    ct = bytes.fromhex(parts[1])
    return aesgcm.decrypt(nonce, ct, None).decode("utf-8")


# ---------------------------------------------------------------------------
# HMAC-SHA256 Data Integrity
# ---------------------------------------------------------------------------

def compute_integrity_hash(canonical_dict: dict) -> str:
    """Compute HMAC-SHA256 over a canonicalized JSON representation."""
    # Sort keys for deterministic serialization
    canonical = json.dumps(canonical_dict, sort_keys=True, separators=(",", ":"), default=str)
    return hmac.new(HMAC_KEY, canonical.encode("utf-8"), hashlib.sha256).hexdigest()


def verify_integrity(canonical_dict: dict, stored_hash: str) -> bool:
    """Verify that a stored HMAC matches the recomputed value."""
    expected = compute_integrity_hash(canonical_dict)
    return hmac.compare_digest(expected, stored_hash)


def sign_row_dict(row: dict) -> str:
    """Compute HMAC-SHA256 for a database row, excluding non-deterministic transient fields."""
    canonical = {
        k: v for k, v in row.items()
        if k not in ("integrity_hash", "created_at", "updated_at")
    }
    return compute_integrity_hash(canonical)


# ---------------------------------------------------------------------------
# Hash-Chained Security Audit Logger
# ---------------------------------------------------------------------------

def log_security_event(
    action: str,
    user_id: int | None = None,
    ip_address: str | None = None,
    details: dict | None = None,
    conn: Any = None,
) -> None:
    """Append a hash-chained entry to the security_audit_logs table."""
    def _write_log(db_conn):
        cursor = db_conn.cursor()
        now = datetime.now(timezone.utc).isoformat()
        details_json = json.dumps(details or {}, default=str)

        effective_user_id = user_id
        if effective_user_id is not None:
            cursor.execute("SELECT id FROM users WHERE id = ?", (effective_user_id,))
            if not cursor.fetchone():
                effective_user_id = None

        # Fetch previous hash for chain
        cursor.execute(
            "SELECT integrity_hash FROM security_audit_logs ORDER BY id DESC LIMIT 1"
        )
        prev_row = cursor.fetchone()
        previous_hash = prev_row["integrity_hash"] if prev_row else "GENESIS"

        # Compute this row's integrity hash
        row_data = {
            "timestamp": now,
            "user_id": effective_user_id,
            "action": action,
            "ip_address": ip_address,
            "details": details_json,
            "previous_hash": previous_hash,
        }
        integrity = compute_integrity_hash(row_data)

        cursor.execute(
            """INSERT INTO security_audit_logs
               (timestamp, user_id, action, ip_address, details, integrity_hash, previous_hash)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (now, effective_user_id, action, ip_address, details_json, integrity, previous_hash),
        )

    if conn is not None:
        _write_log(conn)
    else:
        with get_db_context() as c:
            _write_log(c)



def generate_salt() -> str:
    """Generate a random 32-byte hex salt for per-user key derivation."""
    return os.urandom(32).hex()
