# Lumina Rebuild & Production Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Execute a complete strip, re-architecture, and production-ready rebuild of Lumina Sovereign AI OS into a lean, zero-ML-bloat Python + React 19 monolith conforming to Apple HIG and strict anti-slop guidelines.

**Architecture:** A streamlined Python 3.12 (FastAPI) + React 19 (Vite) single-container monolith. PyTorch, OpenCV, and scikit-learn are replaced with pure-Python deterministic mathematical models (EMA, weighted z-scores, BM25). 16 route files are consolidated into 4 domain routers. Custom CSS is modularized into 4 discrete layers.

**Tech Stack:** FastAPI, Pydantic v2, SQLite (WAL mode), React 19, React Router v7, Vite 8, Lucide React, Pytest, Playwright.

**Spec:** [PRODUCT.md](file:///C:/Users/Arjun%20Gupta/Desktop/Testing/PRODUCT.md) & [DESIGN.md](file:///C:/Users/Arjun%20Gupta/Desktop/Testing/DESIGN.md)

## Global Constraints
- **Zero Heavy ML**: No PyTorch, no OpenCV, no scikit-learn in `requirements.txt`. Bundle size under 50MB.
- **Zero Mock Fallacy**: No simulated mock data disguised as live AI. Demo seeds are explicit and opt-in.
- **Zero Anti-Patterns**: No 4px side-tab border cards, no bounce easing, no emoji icons, zero em-dashes in copy.
- **Git Identity**: Sole author & committer `simpliarjun <contact.arjito@gmail.com>`. One-line commits, all lowercase.

---

### Task 1: Teardown & Strip Dead Code
- [ ] Delete `frontend/src/views/PrivacyCenterView.jsx`
- [ ] Delete `frontend/src/components/ProtectedRoute.jsx`
- [ ] Delete `frontend/src/App.css`
- [ ] Delete `backend/ai/hybrid_router.py`
- [ ] Strip `torch`, `opencv-python-headless`, and `scikit-learn` from `requirements.txt`
- [ ] Commit teardown changes with Git identity pinned

### Task 2: Deterministic Pure-Python Mathematical Engines
- [ ] Refactor `backend/ai/burnout_engine.py`: Replace PyTorch Bi-LSTM with deterministic EMA + weighted z-score fatigue calculation
- [ ] Refactor `backend/ai/dp_rag.py`: Replace PyTorch LocalEmbedder with pure-Python BM25/TF-IDF retrieval over SQLite records
- [ ] Refactor `backend/services/social_sync.py`: Replace hardcoded mock dicts with SQLite-backed CRUD + explicit `/api/social/demo-seed` endpoint
- [ ] Verify unit tests for the deterministic engines pass via pytest
- [ ] Commit with Git identity pinned

### Task 3: Backend Consolidation & Security Hardening
- [ ] Create `backend/core/config.py` with typed Pydantic v2 settings (`pydantic-settings`) and fail-fast production checks
- [ ] Harden `backend/core/waf.py`: In-memory IP rate limiter + standard security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP)
- [ ] Consolidate 16 route modules into 4 domain routers:
  - `backend/routes/auth.py`
  - `backend/routes/tasks.py`
  - `backend/routes/creator.py`
  - `backend/routes/system.py`
- [ ] Fix SPA catchall fallback in `backend/main.py`
- [ ] Run backend pytest suite and confirm all 83+ tests pass
- [ ] Commit with Git identity pinned

### Task 4: Frontend Apple HIG Modularization & Bug Fixes
- [ ] Refactor `frontend/src/index.css` into `tokens.css`, `base.css`, `components.css`, and `responsive.css`
- [ ] Fix `frontend/src/components/TaskModal.jsx:57`: replace `None` with `null`
- [ ] Fix `frontend/src/App.jsx:132`: replace `process.env` with `import.meta.env.PROD`
- [ ] Fix `frontend/public/sw.js:5` & `manifest.json:11`: replace `favicon.ico` with `favicon.svg`
- [ ] Fix `frontend/src/views/TimelineView.jsx:71-72`: fix empty day schedule filter
- [ ] Fix `BrandRadarView.jsx` & `TrendRadarView.jsx`: eliminate 4px side-tab border cards
- [ ] Fix `Dock.jsx`: add responsive horizontal scroll and mobile breakpoints
- [ ] Verify `npm run build` succeeds cleanly
- [ ] Commit with Git identity pinned

### Task 5: Testing, Anti-Slop & Playwright QA
- [ ] Run `impeccable detect` on `frontend/src` and ensure 0 anti-patterns
- [ ] Build end-to-end Playwright test `tests/verify_ui.py` covering desktop and mobile (`390x844`)
- [ ] Run `with_server.py` lifecycle test runner and confirm all E2E checks pass
- [ ] Commit with Git identity pinned

### Task 6: Production Packaging & Branch Finish
- [ ] Create multi-stage `Dockerfile`, `.dockerignore`, `docker-compose.yml`, and `render.yaml`
- [ ] Update `.github/workflows/ci.yml`
- [ ] Polish copy in `README.md` using humanizer / stop-slop rules
- [ ] Run `verification-before-completion` with raw terminal evidence
- [ ] Commit and prepare branch finish
