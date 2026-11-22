"""
Lumina Sovereign OS — Unified Domain Routers
Consolidates all route subsystems into 4 primary domain routers:
  1. auth_router:    Authentication, admin control plane, session management
  2. tasks_router:   Tasks, energy scoring, socratic decomposition, replan
  3. creator_router: Ideas, video analytics, social sync, brand radar, trend radar, marketing
  4. system_router:  Settings, burnout capacity, ergonomics, finance, privacy vault, DP-RAG, tone
"""

from .auth import router as auth_router
from .creator import router as creator_router
from .system import router as system_router
from .tasks import router as tasks_router

__all__ = [
    "auth_router",
    "creator_router",
    "system_router",
    "tasks_router",
]
