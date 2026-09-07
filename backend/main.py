from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
import os

from .db import init_db
from .routes import tasks, burnout, rag, ergonomics, socratic, tone, finance, settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite database and load seeds on startup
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

# Allow local frontend calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.staticfiles import StaticFiles

# Register modular routers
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

# Mount frontend production build if available
frontend_dist = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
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
