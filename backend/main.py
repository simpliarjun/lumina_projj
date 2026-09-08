
from fastapi import FastAPI, Request

from fastapi.responses import JSONResponse

from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

import uvicorn
import os

from .db import init_db
from .routes import tasks, burnout, rag, ergonomics, socratic, tone, finance, settings

@asynccontextmanager
async def lifespan(app: FastAPI):

    init_db()
    print("✨ Luminia OS Backend online. Local-first sovereign runtime active.")
    yield
    print("🛑 Luminia OS Backend shutting down.")

app = FastAPI(
    title="Luminia OS API",
    description="Privacy-Preserving, Human-Centric AI Operating System for the Independent Workforce",
    version="1.0.0",
    lifespan=lifespan
)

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
    allow_headers=["*"],
)

@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(self), microphone=(), geolocation=()"
    response.headers["X-XSS-Protection"] = "1; mode=block"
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

app.include_router(tasks.router)
app.include_router(burnout.router)
app.include_router(rag.router)
app.include_router(ergonomics.router)
app.include_router(socratic.router)
app.include_router(tone.router)
app.include_router(finance.router)
app.include_router(settings.router)

@app.get("/api/health")
def api_health():
    return {
        "system": "Luminia AI Operating System",
        "status": "Operational",
        "mode": "Air-Gapped Local-First",
        "version": "1.0.0"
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
