import os
import logging
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.database.base import engine, Base
from app.api import (
    auth, users, skills, matching, exchange, chat,
    sessions, assessment, roadmap, community, admin, ai_assistant
)

logger = logging.getLogger(__name__)

# ── Database ──────────────────────────────────────────────────────────────────
try:
    Base.metadata.create_all(bind=engine)
except Exception as _db_err:
    logger.warning("Could not create DB tables at startup (DB may not be ready): %s", _db_err)

# ── App ───────────────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="SkillSwap AI API",
    version="1.0.0",
    description="AI-powered peer-to-peer skill exchange platform. Your Skills. Their Knowledge. Endless Possibilities.",
    contact={"name": "SkillSwap AI"},
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Uploads (user avatars etc.) ───────────────────────────────────────────────
os.makedirs("uploads/avatars", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# ── API Routers (all prefixed /api) ──────────────────────────────────────────
app.include_router(auth.router,         prefix="/api", tags=["Authentication"])
app.include_router(users.router,        prefix="/api", tags=["Users"])
app.include_router(skills.router,       prefix="/api", tags=["Skills"])
app.include_router(matching.router,     prefix="/api", tags=["AI Matching"])
app.include_router(exchange.router,     prefix="/api", tags=["Exchange Requests"])
app.include_router(chat.router,         prefix="/api", tags=["Chat & Messaging"])
app.include_router(sessions.router,     prefix="/api", tags=["Learning Sessions"])
app.include_router(assessment.router,   prefix="/api", tags=["Skill Assessment"])
app.include_router(roadmap.router,      prefix="/api", tags=["Learning Roadmaps"])
app.include_router(community.router,    prefix="/api", tags=["Community"])
app.include_router(admin.router,        prefix="/api", tags=["Admin"])
app.include_router(ai_assistant.router, prefix="/api", tags=["AI Assistant"])

# ── Serve React Frontend (SPA) ────────────────────────────────────────────────
# Looks for the built frontend at ../../frontend/dist (relative to this file)
_HERE = Path(__file__).parent                           # backend/app/
_FRONTEND_DIST = (_HERE / ".." / ".." / "frontend" / "dist").resolve()

if _FRONTEND_DIST.exists():
    logger.info("Serving React frontend from: %s", _FRONTEND_DIST)

    # Serve static assets (JS/CSS/images built by Vite)
    _assets_dir = _FRONTEND_DIST / "assets"
    if _assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(_assets_dir)), name="frontend-assets")

    @app.get("/health", tags=["Health"])
    def health():
        return {"status": "healthy"}

    # Catch-all: serve index.html for every non-API, non-asset route (SPA routing)
    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        # Try to serve the exact file first (favicon.ico, robots.txt, etc.)
        requested = _FRONTEND_DIST / full_path
        if requested.exists() and requested.is_file():
            return FileResponse(str(requested))
        # Fallback to index.html so React Router handles the route
        return FileResponse(str(_FRONTEND_DIST / "index.html"))

else:
    logger.info("Frontend dist not found — API-only mode. Run 'npm run build' to enable full-stack serving.")

    @app.get("/", tags=["Root"])
    def root():
        return {
            "message": "SkillSwap AI API",
            "version": "1.0.0",
            "docs": "/docs",
            "note": "Frontend not built yet. Run: npm run build",
            "tagline": "Your Skills. Their Knowledge. Endless Possibilities.",
        }

    @app.get("/health", tags=["Health"])
    def health():
        return {"status": "healthy"}
