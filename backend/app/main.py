import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.database.base import engine, Base
from app.api import auth, users, skills, matching, exchange, chat, sessions, assessment, roadmap, community, admin, ai_assistant

# Create all tables (gracefully skip if DB not available yet)
try:
    Base.metadata.create_all(bind=engine)
except Exception as _db_err:
    import logging
    logging.getLogger(__name__).warning(
        "Could not create DB tables at startup (DB may not be ready): %s", _db_err
    )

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
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads
os.makedirs("uploads/avatars", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# API Routers
app.include_router(auth.router, prefix="/api", tags=["Authentication"])
app.include_router(users.router, prefix="/api", tags=["Users"])
app.include_router(skills.router, prefix="/api", tags=["Skills"])
app.include_router(matching.router, prefix="/api", tags=["AI Matching"])
app.include_router(exchange.router, prefix="/api", tags=["Exchange Requests"])
app.include_router(chat.router, prefix="/api", tags=["Chat & Messaging"])
app.include_router(sessions.router, prefix="/api", tags=["Learning Sessions"])
app.include_router(assessment.router, prefix="/api", tags=["Skill Assessment"])
app.include_router(roadmap.router, prefix="/api", tags=["Learning Roadmaps"])
app.include_router(community.router, prefix="/api", tags=["Community"])
app.include_router(admin.router, prefix="/api", tags=["Admin"])
app.include_router(ai_assistant.router, prefix="/api", tags=["AI Assistant"])


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "SkillSwap AI API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "tagline": "Your Skills. Their Knowledge. Endless Possibilities.",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
