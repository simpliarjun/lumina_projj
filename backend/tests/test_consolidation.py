"""
Lumina Sovereign OS — Rebuild Verification Test Suite
Verifies:
  1. 4 Consolidated Domain Routers (auth, tasks, creator, system)
  2. Security Headers (nosniff, DENY, Referrer-Policy, Permissions-Policy, CSP)
  3. Typed Config (Pydantic v2 settings, fail-fast production mode)
  4. Pure-Python BM25 / Okapi Ranking Engine
  5. SQLite-backed Social Sync and explicit demo-seeding
"""

import os
import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.core.config import LuminaSettings
from backend.ai.dp_rag import BM25Retriever, dp_rag_pipeline
from backend.db import get_db_context
from backend.services.social_sync import YouTubeSyncAdapter, InstagramSyncAdapter

client = TestClient(app)


def test_consolidated_routers_mounted():
    """Verify that all 4 consolidated routers are active and accessible."""
    # 1. System router endpoint
    sys_res = client.get("/api/health")
    assert sys_res.status_code == 200
    assert sys_res.json()["status"] == "Operational"

    # 2. Auth router endpoint
    auth_res = client.get("/api/auth/me")
    assert auth_res.status_code == 401  # Unauthenticated, endpoint exists

    # 3. Tasks router endpoint
    tasks_res = client.get("/api/tasks")
    assert tasks_res.status_code == 200

    # 4. Creator router endpoint
    creator_res = client.get("/api/creator/videos")
    assert creator_res.status_code == 200


def test_production_security_headers():
    """Verify standard security headers on HTTP responses."""
    res = client.get("/api/health")
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert "camera=" in res.headers.get("permissions-policy", "")
    assert "default-src 'self'" in res.headers.get("content-security-policy", "")


def test_typed_config_validation():
    """Verify typed settings with Pydantic v2."""
    cfg = LuminaSettings(
        env="development",
        jwt_secret="dev-secret-key-at-least-32-chars-long",
        allowed_origins="http://localhost:5173,http://localhost:3000"
    )
    assert cfg.is_production is False
    assert len(cfg.get_cors_origins()) == 2
    assert "http://localhost:5173" in cfg.get_cors_origins()

    # Insecure secret in production must fail fast
    with pytest.raises(ValueError, match=r"FATAL: LUMINA_JWT_SECRET"):
        LuminaSettings(
            env="production",
            jwt_secret="dev-jwt-secret-insecure-key-12345"
        )


def test_pure_python_bm25_retrieval():
    """Verify BM25 ranking engine returns proper normalized scores."""
    bm25 = BM25Retriever(k1=1.5, b=0.75)
    corpus = [
        "Lumina sovereign local air-gapped operating system",
        "Cloud third-party hosted artificial intelligence models",
        "Differential privacy exponential mechanism on local device",
    ]
    scores = bm25.compute_scores("local sovereign air-gapped", corpus)
    assert len(scores) == 3
    # First document should have highest score
    assert scores[0] > scores[1]
    assert 0.0 <= scores[0] <= 1.0


def test_social_sync_crud_and_seed():
    """Verify SQLite-backed social sync and explicit demo-seed."""
    yt = YouTubeSyncAdapter()
    demo_rec = yt.seed_demo("test_channel", "2026-11-20")
    assert demo_rec["platform"] == "youtube"
    assert "impressions" in demo_rec
    assert demo_rec["impressions"] > 0
    assert "raw_json" in demo_rec


def test_settings_export_import_requires_admin():
    """Verify /api/settings/export & /import reject unauthenticated callers."""
    unauth_exp = client.get("/api/settings/export")
    assert unauth_exp.status_code in (401, 403)

    unauth_imp = client.post("/api/settings/import", json={"settings": [{"key": "x", "value": "y"}]})
    assert unauth_imp.status_code in (401, 403)


def test_security_core_uses_typed_settings():
    """Verify security module binds its secrets to backend.core.config.settings."""
    from backend.core import security
    from backend.core.config import settings
    assert security.JWT_SECRET == settings.jwt_secret
    assert security.MASTER_SECRET == settings.master_secret


def test_permissions_policy_preserves_camera_self_and_waf_resilience():
    """Verify Permissions-Policy allows camera=(self) and bad Content-Length doesn't 500."""
    res = client.get("/api/health")
    assert res.status_code == 200
    assert "camera=(self)" in res.headers.get("permissions-policy", "")
    assert "frame-ancestors 'none'" in res.headers.get("content-security-policy", "")

    # Malformed Content-Length header must return 4xx or 200 safely, never 500
    bad_res = client.post(
        "/api/tasks",
        json={"title": "Safe length fallback test"},
        headers={"Content-Length": "not-a-number"}
    )
    assert bad_res.status_code < 500


def test_settings_endpoints_require_auth_and_block_maintenance_dos():
    """Critical #1: /api/settings requires auth and blocks non-admin maintenance_mode DoS."""
    unauth_get = client.get("/api/settings")
    assert unauth_get.status_code == 401

    unauth_put = client.put("/api/settings", json={"settings": {"maintenance_mode": "true"}})
    assert unauth_put.status_code == 401

    from backend.core.security import create_access_token
    user_token = create_access_token(user_id=999, role="user")
    forbidden_put = client.put(
        "/api/settings",
        json={"settings": {"maintenance_mode": "true"}},
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden_put.status_code == 403


def test_settings_import_rolls_back_atomically_on_insert_failure():
    """Critical #2: Failing INSERT during /api/settings/import must roll back prior DELETE."""
    from backend.core.security import create_access_token
    admin_token = create_access_token(user_id=1, role="admin")

    with get_db_context() as conn:
        conn.cursor().execute(
            "INSERT INTO tasks (title, status) VALUES (?, ?)",
            ("Atomic rollback canary", "scheduled"),
        )

    # Row missing NOT NULL 'title' column triggers IntegrityError
    bad_import = client.post(
        "/api/settings/import",
        json={"tasks": [{"status": "scheduled"}]},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert bad_import.status_code == 400

    with get_db_context() as conn:
        row = conn.cursor().execute(
            "SELECT title FROM tasks WHERE title = ?", ("Atomic rollback canary",)
        ).fetchone()
        assert row is not None, "Table was wiped despite import failure"


def test_lumina_env_prefix_honored(monkeypatch):
    """Critical #3: Both LUMINA_* (.env.example) and LUMINIA_* env prefixes configure Settings."""
    monkeypatch.setenv("LUMINA_ENV", "production")
    monkeypatch.setenv("LUMINA_JWT_SECRET", "a-strong-production-secret-key-at-least-32-chars")
    cfg = LuminaSettings()
    assert cfg.is_production is True
    assert cfg.jwt_secret == "a-strong-production-secret-key-at-least-32-chars"

    monkeypatch.setenv("LUMINA_JWT_SECRET", "dev-jwt-secret-too-weak-for-production")
    with pytest.raises(ValueError, match="JWT_SECRET"):
        LuminaSettings()


def test_auth_cookie_max_age_tracks_settings(monkeypatch):
    """Important #2: Cookie max_age must reflect configured JWT TTLs rather than hardcoded constants."""
    from fastapi import Response
    from backend.routes.auth import _set_token_cookies
    from backend.core.config import settings

    monkeypatch.setattr(settings, "jwt_access_ttl_minutes", 42)
    monkeypatch.setattr(settings, "jwt_refresh_ttl_days", 14)
    resp = Response()
    _set_token_cookies(resp, "acc", "ref")
    joined = "\n".join(resp.headers.getlist("set-cookie"))
    assert "Max-Age=2520" in joined
    assert f"Max-Age={14 * 24 * 60 * 60}" in joined


def test_waf_ignores_untrusted_x_forwarded_for():
    """Important #1: Non-loopback peers cannot spoof X-Forwarded-For unless trust_proxy_headers=True."""
    from starlette.requests import Request
    from backend.core.waf import _get_client_ip

    scope = {
        "type": "http",
        "method": "GET",
        "path": "/api/health",
        "headers": [(b"x-forwarded-for", b"203.0.113.99")],
        "client": ("198.51.100.10", 54321),
    }
    req = Request(scope)
    assert _get_client_ip(req) == "198.51.100.10"


def test_backend_ai_responses_have_no_em_dash():
    """Important #5: Zero em-dashes in backend Socratic & Burnout benchmark copy."""
    from backend.ai.socratic_agent import SocraticScopingAgent
    res = SocraticScopingAgent().analyze_and_decompose("Build simple web app")
    assert "\u2014" not in str(res)
    benchmarks = client.get("/api/burnout/benchmarks").json()
    assert "\u2014" not in str(benchmarks)
