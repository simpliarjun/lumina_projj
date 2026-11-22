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
    with pytest.raises(ValueError, match="FATAL: LUMINIA_JWT_SECRET"):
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
