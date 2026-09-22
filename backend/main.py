
import os
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .db import init_db
from .core.waf import WAFMiddleware
from .routes import (
    admin,
    auth,
    burnout,
    ergonomics,
    finance,
    marketing,
    privacy,
    rag,
    settings,
    social,
    socratic,
    tasks,
    tone,
    creator,
    trends,
    brand_radar,
)


@asynccontextmanager
async def lifespan(app: FastAPI):

    init_db()
    # Luminia OS Backend online. Local-first sovereign runtime active.
    yield
    # Luminia OS Backend shutting down.

app = FastAPI(
    title="Luminia OS API",
    description="Privacy-Preserving, Human-Centric AI Operating System for the Independent Workforce",
    version="2.0.0",
    lifespan=lifespan
)

# WAF middleware — must be added before CORS so it intercepts first
app.add_middleware(WAFMiddleware)

allowed_origins_env = os.getenv("LUMINIA_ALLOWED_ORIGINS", "")
if allowed_origins_env:
    allowed_origins = [orig.strip() for orig in allowed_origins_env.split(",") if orig.strip()]
else:
    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept", "Authorization", "X-Requested-With"],
)

@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(self), microphone=(), geolocation=()"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains; preload"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self' 'unsafe-inline'; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        "connect-src 'self' ws://localhost:8000 ws://127.0.0.1:8000; "
        "font-src 'self' data:; frame-ancestors 'none'"
    )
    return response

@app.exception_handler(Exception)
async def global_exception_handler(request, exc: Exception):

    import logging
    logging.getLogger("luminia.security").error(f"Internal error on {request.method} {request.url.path}: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal error occurred. All operations remain local and secure."}
    )

from fastapi.staticfiles import StaticFiles

# Auth & admin routes (unauthenticated entry points)
app.include_router(auth.router)
app.include_router(admin.router)

# Core domain routes
app.include_router(tasks.router)
app.include_router(burnout.router)
app.include_router(rag.router)
app.include_router(ergonomics.router)
app.include_router(socratic.router)
app.include_router(tone.router)
app.include_router(finance.router)
app.include_router(settings.router)
app.include_router(marketing.router)

# New capability routes
app.include_router(social.router)
app.include_router(privacy.router)

# Creator Suite routes
app.include_router(creator.router)
app.include_router(trends.router)
app.include_router(brand_radar.router)

import asyncio

from fastapi import WebSocket, WebSocketDisconnect


@app.websocket("/api/telemetry/stream")
async def telemetry_stream(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            # Generate or fetch real-time telemetry
            from .ai.burnout_engine import burnout_engine
            # Simulate real-time fetch (non-blocking)
            assessment = await asyncio.to_thread(burnout_engine.assess_capacity)
            await websocket.send_json(assessment)
            await asyncio.sleep(5)  # Push every 5 seconds
    except WebSocketDisconnect:
        pass

@app.get("/api/health")
def api_health():
    """Real health check: probes the DB and verifies model readiness."""
    import time

    from .ai.burnout_engine import burnout_engine
    from .db import get_db_context

    checks: dict = {}

    # Database probe
    try:
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) AS task_count FROM tasks")
            row = cursor.fetchone()
            checks["database"] = {
                "status": "ok",
                "task_count": int(row["task_count"])
            }
    except Exception as e:
        checks["database"] = {"status": "error", "detail": str(e)}

    # Neural Model probe
    # Using a structural zero-tensor to verify graph readiness without alerting history
    try:
        import numpy as np
        probe_tensor = np.zeros((14, 6), dtype=np.float32)
        score, level = burnout_engine.predict(probe_tensor)
        checks["bi_lstm_engine"] = {
            "status": "ok",
            "sample_score": round(score, 3),
            "level": level
        }
    except Exception as e:
        checks["bi_lstm_engine"] = {"status": "error", "detail": str(e)}

    all_ok = all(v.get("status") == "ok" for v in checks.values())
    return {
        "system": "Luminia AI Operating System",
        "status": "Operational" if all_ok else "Degraded",
        "mode": "Air-Gapped Local-First",
        "version": "1.0.0",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "checks": checks
    }

from fastapi.responses import FileResponse

frontend_dist = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            return JSONResponse(status_code=404, content={"detail": "API endpoint not found"})
        target_file = os.path.join(frontend_dist, full_path)
        if full_path and os.path.isfile(target_file):
            return FileResponse(target_file)
        index_file = os.path.join(frontend_dist, "index.html")
        if os.path.isfile(index_file):
            return FileResponse(index_file)
        return JSONResponse(status_code=404, content={"detail": "Frontend index.html not found"})
else:
    @app.get("/")
    def root():
        return {
            "system": "Luminia AI Operating System",
            "status": "Operational",
            "mode": "Air-Gapped Local-First",
            "version": "1.0.0",
            "docs_url": "/docs"
        }

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
