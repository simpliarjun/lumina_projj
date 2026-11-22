"""
Lumina Sovereign OS — Consolidated System & Sovereign Services Router
Consolidates settings, burnout capacity, ergonomics telemetry, finance forecasting,
privacy vault, differential privacy RAG, and tone calibration.
"""

from fastapi import APIRouter

from .burnout import router as burnout_router
from .ergonomics import router as ergonomics_router
from .finance import router as finance_router
from .privacy import router as privacy_router
from .rag import router as rag_router
from .settings import router as settings_router
from .tone import router as tone_router

router = APIRouter(tags=["system-services"])

# Mount sub-domain routers under consolidated system plane
router.include_router(settings_router)
router.include_router(burnout_router)
router.include_router(ergonomics_router)
router.include_router(finance_router)
router.include_router(privacy_router)
router.include_router(rag_router)
router.include_router(tone_router)
