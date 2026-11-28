from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.core.config import settings

router = APIRouter()


@router.post("/ai/chat")
def chat(body: dict, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.ai.chatbot import chat_with_gemini, ConfigurationError
    if not settings.GEMINI_API_KEY:
        return {
            "response": None,
            "error": "Gemini API key is not configured. Please add GEMINI_API_KEY to your backend .env file. See README for setup instructions.",
            "configured": False,
        }
    messages = body.get("messages", [])
    user_message = body.get("message", "")
    if not user_message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    try:
        response = chat_with_gemini(messages, user_message, settings.GEMINI_API_KEY)
        return {"response": response, "configured": True}
    except ConfigurationError as e:
        return {"response": None, "error": str(e), "configured": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")


@router.get("/ai/recommend-skills")
def recommend_skills(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.ai.recommendation import recommend_skills_for_user
    try:
        recommendations = recommend_skills_for_user(current_user.id, db)
        return recommendations
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation error: {str(e)}")


@router.get("/ai/progress-analysis")
def progress_analysis(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.ai.progress_analyzer import analyze_progress
    try:
        analysis = analyze_progress(current_user.id, db)
        return analysis
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis error: {str(e)}")
