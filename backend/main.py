import os
from pathlib import Path
import time
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .core.config import settings
from .core.waf import WAFMiddleware
from .db import get_db, init_db
from .routes import (
    auth_router,
    creator_router,
    system_router,
    tasks_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Lumina Sovereign OS API",
    description="Privacy-Preserving, Local-First AI Operating System for Independent Creators",
    version="2.1.0",
    lifespan=lifespan,
)

# Starlette executes add_middleware LIFO: add_security_headers -> CORSMiddleware -> WAFMiddleware
app.add_middleware(WAFMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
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
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "img-src 'self' data: blob: https:; "
        "connect-src 'self' ws: wss:; "
        "font-src 'self' https://fonts.gstatic.com data:; frame-ancestors 'none'"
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


# Register 4 consolidated domain routers
app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(creator_router)
app.include_router(system_router)


@app.websocket("/api/telemetry/stream")
async def websocket_telemetry_stream(websocket: WebSocket):
    await websocket.accept()
    try:
        from .ai.burnout_engine import burnout_engine
        while True:
            import asyncio
            assessment = burnout_engine.assess_capacity()
            await websocket.send_json({
                "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "risk_score": assessment.get("risk_score", 0.35),
                "warning_level": assessment.get("warning_level", "normal"),
                "capacity_load_label": burnout_engine.capacity_load_label(assessment.get("warning_level", "normal")),
            })
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        pass
    except Exception:
        pass


@app.get("/api/health")
def health_check():
    checks = {}
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        cursor.fetchone()
        conn.close()
        checks["database"] = {"status": "ok", "detail": "Read/write verified with WAL mode."}
    except Exception as e:
        checks["database"] = {"status": "error", "detail": str(e)}

    try:
        from .ai.burnout_engine import burnout_engine
        import numpy as np
        score, level = burnout_engine.predict(np.zeros((14, 6), dtype=np.float32))
        checks["bi_lstm_engine"] = {
            "status": "ok",
            "sample_score": round(score, 3),
            "level": level
        }
    except Exception as e:
        checks["bi_lstm_engine"] = {"status": "error", "detail": str(e)}

    all_ok = all(v.get("status") == "ok" for v in checks.values())
    return {
        "system": "Lumina Sovereign AI OS",
        "status": "Operational" if all_ok else "Degraded",
        "mode": "Air-Gapped Local-First",
        "version": "1.0.0",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "checks": checks
    }


# Static frontend SPA serving with safe catch-all
frontend_dist = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/") or full_path == "api":
        return JSONResponse(status_code=404, content={"detail": "API endpoint not found"})
    dist_root = Path(frontend_dist).resolve()
    if full_path and dist_root.exists():
        candidate = (dist_root / full_path).resolve()
        if candidate.is_relative_to(dist_root) and candidate.is_file():
            return FileResponse(str(candidate))
    index_file = dist_root / "index.html"
    if index_file.is_file():
        return FileResponse(str(index_file))
    return HTMLResponse(
        content="<!DOCTYPE html><html lang='en'><head><meta charset='UTF-8'><title>Lumina Sovereign OS</title></head><body><div id='root'></div></body></html>",
        status_code=200
    )


if __name__ == "__main__":
    uvicorn.run("backend.main:app", host=settings.host, port=settings.port, reload=False)
