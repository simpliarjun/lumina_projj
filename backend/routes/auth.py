"""
Luminia Sovereign OS — Authentication & Registration Routes

Endpoints:
  POST /api/auth/register  — Create a new user account
  POST /api/auth/login     — Authenticate and issue token pair
  POST /api/auth/refresh   — Rotate refresh token
  POST /api/auth/logout    — Revoke all sessions
  GET  /api/auth/me        — Return current user profile
"""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field, field_validator

from ..core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_salt,
    get_current_user,
    hash_password,
    log_security_event,
    verify_password,
)
from ..db import get_db_context

router = APIRouter(prefix="/api/auth", tags=["auth"])


# ---------------------------------------------------------------------------
# Request / Response Models
# ---------------------------------------------------------------------------

class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field("", max_length=150)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email format.")
        return v


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class RefreshRequest(BaseModel):
    refresh_token: str | None = None



# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _set_token_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    """Set HttpOnly cookies for both tokens."""
    response.set_cookie(
        key="luminia_access_token",
        value=access_token,
        httponly=True,
        samesite="strict",
        max_age=15 * 60,  # 15 minutes
        path="/",
    )
    response.set_cookie(
        key="luminia_refresh_token",
        value=refresh_token,
        httponly=True,
        samesite="strict",
        max_age=7 * 24 * 60 * 60,  # 7 days
        path="/api/auth",
    )


def _clear_token_cookies(response: Response) -> None:
    response.delete_cookie("luminia_access_token", path="/")
    response.delete_cookie("luminia_refresh_token", path="/api/auth")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post("/register")
def register(payload: RegisterRequest, request: Request, response: Response):
    """Register a new user. The first user automatically becomes admin."""
    now = datetime.now(timezone.utc).isoformat()
    ip = _get_client_ip(request)

    with get_db_context() as conn:
        cursor = conn.cursor()

        # Check if email already exists
        cursor.execute("SELECT id FROM users WHERE email = ?", (payload.email,))
        if cursor.fetchone():
            raise HTTPException(status_code=409, detail="Email already registered.")

        # First user becomes admin
        cursor.execute("SELECT COUNT(*) as cnt FROM users")
        user_count = cursor.fetchone()["cnt"]
        role = "admin" if user_count == 0 else "user"

        hashed = hash_password(payload.password)
        salt = generate_salt()

        cursor.execute(
            """INSERT INTO users (email, hashed_password, role, is_active, created_at, updated_at)
               VALUES (?, ?, ?, 1, ?, ?)""",
            (payload.email, hashed, role, now, now),
        )
        user_id = cursor.lastrowid

        cursor.execute(
            """INSERT INTO user_profiles (user_id, full_name, display_name, encryption_salt, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, payload.full_name, payload.full_name or payload.email.split("@")[0], salt, now),
        )

        # Issue tokens
        access = create_access_token(user_id, role)
        refresh, jti, fid = create_refresh_token(user_id)
        expires = datetime.now(timezone.utc).__add__(__import__("datetime").timedelta(days=7)).isoformat()

        cursor.execute(
            """INSERT INTO refresh_tokens (user_id, jti, family_id, expires_at, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, jti, fid, expires, now),
        )

        log_security_event("register", user_id, ip, {"email": payload.email, "role": role}, conn=conn)

    _set_token_cookies(response, access, refresh)

    return {
        "user_id": user_id,
        "email": payload.email,
        "role": role,
        "access_token": access,
        "user": {
            "id": user_id,
            "email": payload.email,
            "role": role,
        },
    }


@router.get("/setup-status")
def setup_status():
    """Check if the instance requires initial primary administrator bootstrap."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as cnt FROM users")
        cnt = cursor.fetchone()["cnt"]
        return {
            "setup_required": cnt == 0,
            "admin_exists": cnt > 0,
            "user_count": cnt,
        }


@router.post("/login")
def login(payload: LoginRequest, request: Request, response: Response):
    """Authenticate with email + password, issue dual token pair."""
    ip = _get_client_ip(request)
    now = datetime.now(timezone.utc).isoformat()

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email = ?", (payload.email,))
        user = cursor.fetchone()

        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password.")

        user_dict = dict(user)

        # Check account lock
        if user_dict.get("locked_until"):
            lock_time = datetime.fromisoformat(user_dict["locked_until"])
            if datetime.now(timezone.utc) < lock_time:
                raise HTTPException(status_code=429, detail="Account temporarily locked due to too many failed attempts.")
            else:
                # Lock expired, reset
                cursor.execute("UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?", (user_dict["id"],))

        if not user_dict.get("is_active"):
            raise HTTPException(status_code=403, detail="Account is deactivated.")

        if not verify_password(payload.password, user_dict["hashed_password"]):
            # Increment failed attempts
            attempts = (user_dict.get("failed_login_attempts") or 0) + 1
            lock_until = None
            if attempts >= 5:
                from datetime import timedelta
                lockout_minutes = int(__import__("os").getenv("WAF_LOCKOUT_MINUTES", "15"))
                lock_until = (datetime.now(timezone.utc) + timedelta(minutes=lockout_minutes)).isoformat()
                cursor.execute(
                    "UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?",
                    (attempts, lock_until, now, user_dict["id"]),
                )
                log_security_event("account_locked", user_dict["id"], ip, {"email": payload.email, "attempts": attempts}, conn=conn)
                conn.commit()
                raise HTTPException(status_code=429, detail="Account locked due to consecutive failed attempts.")

            cursor.execute(
                "UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?",
                (attempts, lock_until, now, user_dict["id"]),
            )
            log_security_event("failed_login", user_dict["id"], ip, {"email": payload.email, "attempts": attempts}, conn=conn)
            conn.commit()
            raise HTTPException(status_code=401, detail="Invalid email or password.")

        # Successful login — reset failed attempts
        cursor.execute(
            "UPDATE users SET failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?",
            (now, user_dict["id"]),
        )

        # Issue tokens
        access = create_access_token(user_dict["id"], user_dict["role"])
        refresh, jti, fid = create_refresh_token(user_dict["id"])
        from datetime import timedelta
        expires = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()

        cursor.execute(
            """INSERT INTO refresh_tokens (user_id, jti, family_id, expires_at, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (user_dict["id"], jti, fid, expires, now),
        )

        log_security_event("login", user_dict["id"], ip, {"email": payload.email}, conn=conn)

    _set_token_cookies(response, access, refresh)

    return {
        "user_id": user_dict["id"],
        "email": user_dict["email"],
        "role": user_dict["role"],
        "access_token": access,
        "user": {
            "id": user_dict["id"],
            "email": user_dict["email"],
            "role": user_dict["role"],
        },
    }


@router.post("/refresh")
def refresh_token(request: Request, response: Response, payload: RefreshRequest | None = None):
    """Rotate refresh token. Detects reuse and revokes entire family."""
    token = (payload.refresh_token if payload and payload.refresh_token else None) or request.cookies.get("luminia_refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Refresh token required.")

    payload_jwt = decode_token(token)
    if payload_jwt.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type.")

    jti = payload_jwt.get("jti")
    fid = payload_jwt.get("fid")
    user_id = int(payload_jwt["sub"])
    now = datetime.now(timezone.utc).isoformat()
    ip = _get_client_ip(request)

    with get_db_context() as conn:
        cursor = conn.cursor()

        # Look up the token record
        cursor.execute("SELECT * FROM refresh_tokens WHERE jti = ?", (jti,))
        token_record = cursor.fetchone()

        if not token_record:
            raise HTTPException(status_code=401, detail="Refresh token not found.")

        if token_record["is_revoked"]:
            # TOKEN REUSE DETECTED — revoke the entire family
            cursor.execute(
                "UPDATE refresh_tokens SET is_revoked = 1 WHERE family_id = ?",
                (fid,),
            )
            log_security_event("token_reuse_detected", user_id, ip, {"family_id": fid}, conn=conn)
            _clear_token_cookies(response)
            raise HTTPException(status_code=401, detail="Token reuse detected. All sessions revoked.")

        # Revoke the used token
        cursor.execute("UPDATE refresh_tokens SET is_revoked = 1 WHERE id = ?", (token_record["id"],))

        # Get user info
        cursor.execute("SELECT role FROM users WHERE id = ? AND is_active = 1", (user_id,))
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=401, detail="User not found or deactivated.")

        # Issue new pair within the same family
        new_access = create_access_token(user_id, user["role"])
        new_refresh, new_jti, _ = create_refresh_token(user_id, family_id=fid)
        from datetime import timedelta
        expires = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()

        cursor.execute(
            """INSERT INTO refresh_tokens (user_id, jti, family_id, expires_at, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, new_jti, fid, expires, now),
        )

        log_security_event("token_refresh", user_id, ip, conn=conn)

    _set_token_cookies(response, new_access, new_refresh)
    return {"access_token": new_access, "refreshed": True}


@router.post("/logout")
def logout(request: Request, response: Response):
    """Revoke all refresh tokens for the current user."""
    from ..core.security import _extract_token

    token = _extract_token(request)
    ip = _get_client_ip(request)

    if token:
        try:
            payload = decode_token(token)
            user_id = int(payload["sub"])
            with get_db_context() as conn:
                cursor = conn.cursor()
                cursor.execute("UPDATE refresh_tokens SET is_revoked = 1 WHERE user_id = ?", (user_id,))
                log_security_event("logout", user_id, ip, conn=conn)
        except Exception:
            pass

    _clear_token_cookies(response)
    return {"success": True, "message": "Logged out successfully."}


@router.get("/me")
def get_me(request: Request):
    """Return the current authenticated user's profile."""
    user = get_current_user(request)
    user_id = user["user_id"]

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """SELECT u.id, u.email, u.role, u.is_active, u.created_at,
                      p.full_name, p.display_name, p.avatar_path, p.bio, p.chronotype
               FROM users u
               LEFT JOIN user_profiles p ON u.id = p.user_id
               WHERE u.id = ?""",
            (user_id,),
        )
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="User not found.")

        return dict(row)
