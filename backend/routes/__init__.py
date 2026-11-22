"""
Lumina Sovereign OS — Unified Domain Routers
Consolidates 16 route modules into 4 primary domain routers:
  1. auth_router:    Authentication, admin control plane, session management
  2. tasks_router:   Tasks, energy scoring, socratic decomposition, replan
  3. creator_router: Ideas, video analytics, social sync, brand radar, trend radar, marketing
  4. system_router:  Settings, burnout capacity, ergonomics, finance, privacy vault, DP-RAG, tone
"""

from fastapi import APIRouter

from . import (
    admin,
    auth,
    brand_radar,
    burnout,
    creator,
    ergonomics,
    finance,
    marketing,
    privacy,
    rag,
    settings,
    social,
    socratic,
    system,
    tasks,
    tone,
    trends,
)

# 1. Consolidated Auth & Admin Router
auth_router = APIRouter()
auth_router.include_router(auth.router)
auth_router.include_router(admin.router)

# 2. Consolidated Tasks & Socratic Planning Router
tasks_router = APIRouter()
tasks_router.include_router(tasks.router)
tasks_router.include_router(socratic.router)

# 3. Consolidated Creator Suite Router
creator_router = APIRouter()
creator_router.include_router(creator.router)
creator_router.include_router(brand_radar.router)
creator_router.include_router(marketing.router)
creator_router.include_router(social.router)
creator_router.include_router(trends.router)

# 4. Consolidated System & Sovereign Services Router
system_router = APIRouter()
system_router.include_router(system.router)

__all__ = [
    "auth_router",
    "tasks_router",
    "creator_router",
    "system_router",
    "admin",
    "auth",
    "brand_radar",
    "burnout",
    "creator",
    "ergonomics",
    "finance",
    "marketing",
    "privacy",
    "rag",
    "settings",
    "social",
    "socratic",
    "system",
    "tasks",
    "tone",
    "trends",
]
