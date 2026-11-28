from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.base import get_db
from app.core.dependencies import get_current_user

router = APIRouter()


def _serialize_match(match, current_user_id: int, db):
    from app.models.models import User, UserTeachingSkill, UserLearningSkill, Skill
    other_id = match.user2_id if match.user1_id == current_user_id else match.user1_id
    other = db.query(User).filter(User.id == other_id).first()
    if not other:
        return None
    teach_names = [db.query(Skill).filter(Skill.id == s.skill_id).first().name
                   for s in db.query(UserTeachingSkill).filter(UserTeachingSkill.user_id == other_id).all()
                   if db.query(Skill).filter(Skill.id == s.skill_id).first()]
    learn_names = [db.query(Skill).filter(Skill.id == s.skill_id).first().name
                   for s in db.query(UserLearningSkill).filter(UserLearningSkill.user_id == other_id).all()
                   if db.query(Skill).filter(Skill.id == s.skill_id).first()]
    return {
        "id": match.id,
        "compatibility_score": float(match.compatibility_score),
        "skill_compatibility": float(match.skill_compatibility or 0),
        "proficiency_score": float(match.proficiency_score or 0),
        "goal_similarity": float(match.goal_similarity or 0),
        "availability_score": float(match.availability_score or 0),
        "review_score": float(match.review_score or 0),
        "language_score": float(match.language_score or 0),
        "explanation": match.explanation,
        "matched_teaching_skills": match.matched_teaching_skills or [],
        "matched_learning_skills": match.matched_learning_skills or [],
        "matched_user": {
            "id": other.id, "full_name": other.full_name,
            "profile_image": other.profile_image, "bio": other.bio,
            "location": other.location, "time_credits": other.time_credits,
            "teaching_skills": teach_names, "learning_skills": learn_names,
        }
    }


@router.get("/matches")
def get_matches(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Match
    from app.ai.matching_engine import run_matching_for_user
    matches = db.query(Match).filter(
        (Match.user1_id == current_user.id) | (Match.user2_id == current_user.id)
    ).order_by(Match.compatibility_score.desc()).all()
    if not matches:
        try:
            run_matching_for_user(current_user.id, db)
            matches = db.query(Match).filter(
                (Match.user1_id == current_user.id) | (Match.user2_id == current_user.id)
            ).order_by(Match.compatibility_score.desc()).all()
        except Exception:
            pass
    result = []
    for m in matches:
        s = _serialize_match(m, current_user.id, db)
        if s:
            result.append(s)
    return result


@router.post("/matches/refresh")
def refresh_matches(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Match
    from app.ai.matching_engine import run_matching_for_user
    try:
        results = run_matching_for_user(current_user.id, db)
        return {"message": f"Found {len(results)} matches", "count": len(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Matching engine error: {str(e)}")


@router.get("/matches/{match_id}")
def get_match(match_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Match
    match = db.query(Match).filter(
        Match.id == match_id,
        (Match.user1_id == current_user.id) | (Match.user2_id == current_user.id)
    ).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    return _serialize_match(match, current_user.id, db)
