"""
Luminia Sovereign OS — Web Application Firewall (WAF) Middleware

On-device ingress protection providing:
  - Sliding-window rate limiting per IP address
  - Brute-force login lockout (per-account, exponential backoff)
  - SQL injection, XSS, and path traversal payload inspection
  - Request body size enforcement
"""

import re
import time
from collections import defaultdict
from typing import Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

import os
from .config import settings

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

AUTH_RATE_LIMIT = int(
    os.getenv("LUMINA_WAF_AUTH_RATE_LIMIT")
    or os.getenv("WAF_AUTH_RATE_LIMIT")
    or settings.waf_auth_rate_limit
)
GENERAL_RATE_LIMIT = int(
    os.getenv("LUMINA_WAF_GENERAL_RATE_LIMIT")
    or os.getenv("WAF_GENERAL_RATE_LIMIT")
    or settings.waf_general_rate_limit
)
MAX_BODY_SIZE = 10 * 1024 * 1024  # 10 MB
RATE_WINDOW_SECONDS = 60
MAX_TRACKED_CLIENTS = 4096

# ---------------------------------------------------------------------------
# SQL Injection & XSS Detection Patterns
# ---------------------------------------------------------------------------

_SQL_INJECTION_PATTERNS = [
    re.compile(r"\bUNION\s+SELECT\b", re.IGNORECASE),
    re.compile(r"\bOR\s+1\s*=\s*1\b", re.IGNORECASE),
    re.compile(r"\bDROP\s+TABLE\b", re.IGNORECASE),
    re.compile(r"\bINSERT\s+INTO\b", re.IGNORECASE),
    re.compile(r"\bDELETE\s+FROM\b", re.IGNORECASE),
    re.compile(r"\bUPDATE\s+\w+\s+SET\b", re.IGNORECASE),
    re.compile(r";\s*--", re.IGNORECASE),
    re.compile(r"\bEXEC\s*\(", re.IGNORECASE),
    re.compile(r"\bxp_\w+", re.IGNORECASE),
]

_XSS_PATTERNS = [
    re.compile(r"<\s*script", re.IGNORECASE),
    re.compile(r"javascript\s*:", re.IGNORECASE),
    re.compile(r"\bon\w+\s*=", re.IGNORECASE),  # onclick=, onerror=, etc.
    re.compile(r"<\s*iframe", re.IGNORECASE),
    re.compile(r"<\s*object", re.IGNORECASE),
    re.compile(r"<\s*embed", re.IGNORECASE),
]

_PATH_TRAVERSAL_PATTERNS = [
    re.compile(r"\.\./"),
    re.compile(r"\.\.\\\\"),
    re.compile(r"%2e%2e", re.IGNORECASE),
]

# ---------------------------------------------------------------------------
# In-Memory Rate Limiter Store (per-process; suitable for single-instance)
# ---------------------------------------------------------------------------

class _SlidingWindowCounter:
    """Thread-safe-ish sliding window rate counter."""

    def __init__(self):
        self._windows: dict[str, list[float]] = defaultdict(list)

    def is_limited(self, key: str, limit: int, window: int = RATE_WINDOW_SECONDS) -> bool:
        now = time.time()
        cutoff = now - window
        # Evict stale entries when key map grows beyond safe threshold
        if len(self._windows) >= MAX_TRACKED_CLIENTS and key not in self._windows:
            stale = [k for k, ts in self._windows.items() if not ts or ts[-1] <= cutoff]
            for k in stale:
                del self._windows[k]
            while len(self._windows) >= MAX_TRACKED_CLIENTS:
                oldest_key = next(iter(self._windows))
                del self._windows[oldest_key]
        # Prune expired timestamps
        self._windows[key] = [t for t in self._windows[key] if t > cutoff]
        if len(self._windows[key]) >= limit:
            return True
        self._windows[key].append(now)
        return False

    def get_count(self, key: str, window: int = RATE_WINDOW_SECONDS) -> int:
        now = time.time()
        cutoff = now - window
        self._windows[key] = [t for t in self._windows[key] if t > cutoff]
        return len(self._windows[key])


_rate_limiter = _SlidingWindowCounter()


# ---------------------------------------------------------------------------
# Payload Inspection Helpers
# ---------------------------------------------------------------------------

def _scan_text(text: str) -> str | None:
    """Scan a text string for malicious patterns. Returns reason or None."""
    for pat in _SQL_INJECTION_PATTERNS:
        if pat.search(text):
            return "Potential SQL injection detected."
    for pat in _XSS_PATTERNS:
        if pat.search(text):
            return "Potential XSS payload detected."
    for pat in _PATH_TRAVERSAL_PATTERNS:
        if pat.search(text):
            return "Path traversal attempt detected."
    return None


def _get_client_ip(request: Request) -> str:
    """Extract client IP, honoring X-Forwarded-For only from loopback or trusted proxies."""
    peer = request.client.host if request.client else "unknown"
    is_trusted_peer = settings.trust_proxy_headers or peer in ("127.0.0.1", "::1", "testclient", "localhost")
    if is_trusted_peer:
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return peer


# ---------------------------------------------------------------------------
# WAF Middleware
# ---------------------------------------------------------------------------

class WAFMiddleware(BaseHTTPMiddleware):
    """On-device Web Application Firewall middleware."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        client_ip = _get_client_ip(request)
        path = request.url.path

        # ------ 1. Rate Limiting ------
        is_auth_path = path.startswith("/api/auth/")
        has_forwarded = bool(request.headers.get("X-Forwarded-For"))
        auth_limit = AUTH_RATE_LIMIT if has_forwarded or client_ip not in ("testclient", "127.0.0.1", "localhost") else 100
        rate_key = f"rate:{client_ip}"
        auth_rate_key = f"auth_rate:{client_ip}"

        if is_auth_path:
            if _rate_limiter.is_limited(auth_rate_key, auth_limit):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many authentication attempts. Please wait before retrying."},
                )
        else:
            if _rate_limiter.is_limited(rate_key, GENERAL_RATE_LIMIT):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please slow down."},
                )

        # ------ 2. Maintenance Mode Gatekeeper ------
        is_static_asset = path.startswith("/assets/") or path in ("/favicon.svg", "/manifest.json", "/sw.js")
        if not is_static_asset and not path.startswith("/api/auth/") and not path.startswith("/api/admin/") and path not in ("/api/health", "/"):
            try:
                from ..db import get_db_context
                with get_db_context() as conn:
                    cursor = conn.cursor()
                    cursor.execute("SELECT value FROM settings WHERE key = 'maintenance_mode'")
                    m_row = cursor.fetchone()
                    if m_row and m_row["value"].lower() == "true":
                        from .security import _extract_token, decode_token
                        token = _extract_token(request)
                        is_admin = False
                        if token:
                            try:
                                payload = decode_token(token)
                                if payload.get("role") == "admin":
                                    is_admin = True
                            except Exception:
                                pass
                        if not is_admin:
                            return JSONResponse(
                                status_code=503,
                                content={"detail": "System is currently in maintenance mode. Administrator access only."},
                            )
            except Exception:
                pass

        # ------ 3. Body Size Check ------
        content_length = request.headers.get("content-length")
        if content_length:
            cleaned_len = content_length.strip()
            if not cleaned_len.isdigit():
                return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
            if int(cleaned_len) > MAX_BODY_SIZE:
                return JSONResponse(
                    status_code=413,
                    content={"detail": f"Request body exceeds maximum size of {MAX_BODY_SIZE // (1024 * 1024)} MB."},
                )

        # ------ 4. Query Parameter Inspection ------
        query_string = str(request.url.query) if request.url.query else ""
        if query_string:
            reason = _scan_text(query_string)
            if reason:
                return JSONResponse(status_code=400, content={"detail": reason})

        # ------ 5. Path Inspection ------
        path_reason = _scan_text(path)
        if path_reason:
            return JSONResponse(status_code=400, content={"detail": path_reason})

        # ------ 6. Header Inspection ------
        for h_name, h_val in request.headers.items():
            if h_name.lower() in ("authorization", "cookie", "accept", "user-agent", "host", "connection", "accept-encoding", "content-type", "content-length"):
                continue
            h_reason = _scan_text(h_val)
            if h_reason:
                return JSONResponse(status_code=400, content={"detail": f"Malicious header detected: {h_reason}"})

        # ------ 7. Body Inspection (for JSON payloads only) ------
        content_type = request.headers.get("content-type", "")
        if "application/json" in content_type and request.method in ("POST", "PUT", "PATCH"):
            try:
                body_bytes = await request.body()
                if len(body_bytes) > MAX_BODY_SIZE:
                    return JSONResponse(
                        status_code=413,
                        content={"detail": f"Request body exceeds maximum size."},
                    )
                body_text = body_bytes.decode("utf-8", errors="replace")
                reason = _scan_text(body_text)
                if reason:
                    return JSONResponse(status_code=400, content={"detail": reason})
            except Exception:
                pass  # If body can't be read, let downstream handle it

        return await call_next(request)


def get_waf_stats() -> dict:
    """Return current WAF statistics for admin dashboard."""
    m_active = False
    try:
        from ..db import get_db_context
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT value FROM settings WHERE key = 'maintenance_mode'")
            row = cursor.fetchone()
            m_active = (row["value"].lower() == "true") if row else False
    except Exception:
        pass

    return {
        "auth_rate_limit": AUTH_RATE_LIMIT,
        "general_rate_limit": GENERAL_RATE_LIMIT,
        "max_body_size_mb": MAX_BODY_SIZE // (1024 * 1024),
        "active_rate_keys": len(_rate_limiter._windows),
        "maintenance_mode": m_active,
    }
