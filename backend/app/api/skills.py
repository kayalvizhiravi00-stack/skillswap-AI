from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, List
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import (SkillCreate, TeachingSkillCreate, LearningSkillCreate,
                                   AvailabilityCreate, LanguageCreate)

router = APIRouter()


@router.get("/skills/categories")
def get_categories(db: Session = Depends(get_db)):
    from app.models.models import SkillCategory
    cats = db.query(SkillCategory).order_by(SkillCategory.name).all()
    return [{"id": c.id, "name": c.name, "description": c.description, "icon": c.icon} for c in cats]


@router.get("/skills")
def search_skills(
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    from app.models.models import Skill, SkillCategory
    q = db.query(Skill)
    if search:
        q = q.filter(Skill.name.ilike(f"%{search}%"))
    if category_id:
        q = q.filter(Skill.category_id == category_id)
    skills = q.order_by(Skill.name).limit(100).all()
    result = []
    for s in skills:
        cat_name = s.category.name if s.category else None
        result.append({"id": s.id, "name": s.name, "description": s.description,
                        "category_id": s.category_id, "category_name": cat_name})
    return result


@router.post("/skills")
def create_skill(skill_data: SkillCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Skill
    existing = db.query(Skill).filter(
        Skill.name.ilike(skill_data.name), Skill.category_id == skill_data.category_id
    ).first()
    if existing:
        return {"id": existing.id, "name": existing.name, "description": existing.description,
                "category_id": existing.category_id}
    skill = Skill(name=skill_data.name, description=skill_data.description,
                  category_id=skill_data.category_id, is_predefined=False)
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return {"id": skill.id, "name": skill.name, "description": skill.description, "category_id": skill.category_id}


# ── Teaching Skills ──

@router.get("/users/me/teaching-skills")
def get_teaching_skills(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserTeachingSkill, Skill
    items = db.query(UserTeachingSkill).filter(UserTeachingSkill.user_id == current_user.id).all()
    result = []
    for item in items:
        skill = db.query(Skill).filter(Skill.id == item.skill_id).first()
        result.append({
            "id": item.id, "skill_id": item.skill_id,
            "skill_name": skill.name if skill else "", "skill_description": skill.description if skill else "",
            "category_name": skill.category.name if skill and skill.category else "",
            "proficiency_level": item.proficiency_level, "description": item.description,
            "years_experience": float(item.years_experience) if item.years_experience else 0,
        })
    return result


@router.post("/users/me/teaching-skills")
def add_teaching_skill(data: TeachingSkillCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserTeachingSkill, Skill
    skill = db.query(Skill).filter(Skill.id == data.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    existing = db.query(UserTeachingSkill).filter(
        UserTeachingSkill.user_id == current_user.id,
        UserTeachingSkill.skill_id == data.skill_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already have this teaching skill")
    item = UserTeachingSkill(
        user_id=current_user.id, skill_id=data.skill_id,
        proficiency_level=data.proficiency_level, description=data.description,
        years_experience=data.years_experience or 0,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "skill_id": item.skill_id, "skill_name": skill.name,
            "proficiency_level": item.proficiency_level, "description": item.description}


@router.delete("/users/me/teaching-skills/{item_id}")
def remove_teaching_skill(item_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserTeachingSkill
    item = db.query(UserTeachingSkill).filter(
        UserTeachingSkill.id == item_id, UserTeachingSkill.user_id == current_user.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Teaching skill not found")
    db.delete(item)
    db.commit()
    return {"message": "Teaching skill removed"}


# ── Learning Skills ──

@router.get("/users/me/learning-skills")
def get_learning_skills(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserLearningSkill, Skill
    items = db.query(UserLearningSkill).filter(UserLearningSkill.user_id == current_user.id).all()
    result = []
    for item in items:
        skill = db.query(Skill).filter(Skill.id == item.skill_id).first()
        result.append({
            "id": item.id, "skill_id": item.skill_id,
            "skill_name": skill.name if skill else "", "category_name": skill.category.name if skill and skill.category else "",
            "current_level": item.current_level, "goal_level": item.goal_level, "priority": item.priority,
        })
    return result


@router.post("/users/me/learning-skills")
def add_learning_skill(data: LearningSkillCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserLearningSkill, Skill
    skill = db.query(Skill).filter(Skill.id == data.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    existing = db.query(UserLearningSkill).filter(
        UserLearningSkill.user_id == current_user.id, UserLearningSkill.skill_id == data.skill_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already have this learning skill")
    item = UserLearningSkill(
        user_id=current_user.id, skill_id=data.skill_id,
        current_level=data.current_level, goal_level=data.goal_level, priority=data.priority or 1,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "skill_id": item.skill_id, "skill_name": skill.name,
            "current_level": item.current_level, "goal_level": item.goal_level}


@router.delete("/users/me/learning-skills/{item_id}")
def remove_learning_skill(item_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserLearningSkill
    item = db.query(UserLearningSkill).filter(
        UserLearningSkill.id == item_id, UserLearningSkill.user_id == current_user.id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Learning skill not found")
    db.delete(item)
    db.commit()
    return {"message": "Learning skill removed"}


# ── Availability ──

@router.get("/users/me/availability")
def get_availability(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserAvailability
    items = db.query(UserAvailability).filter(UserAvailability.user_id == current_user.id).all()
    return [{"id": i.id, "day_of_week": i.day_of_week, "start_time": str(i.start_time),
             "end_time": str(i.end_time), "timezone": i.timezone} for i in items]


@router.post("/users/me/availability")
def set_availability(slots: List[AvailabilityCreate], db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserAvailability
    db.query(UserAvailability).filter(UserAvailability.user_id == current_user.id).delete()
    for slot in slots:
        item = UserAvailability(
            user_id=current_user.id, day_of_week=slot.day_of_week,
            start_time=slot.start_time, end_time=slot.end_time, timezone=slot.timezone or "UTC"
        )
        db.add(item)
    db.commit()
    return {"message": f"Set {len(slots)} availability slots"}


# ── Languages ──

@router.get("/users/me/languages")
def get_languages(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserLanguage
    items = db.query(UserLanguage).filter(UserLanguage.user_id == current_user.id).all()
    return [{"id": i.id, "language": i.language, "proficiency": i.proficiency} for i in items]


@router.post("/users/me/languages")
def add_language(data: LanguageCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import UserLanguage
    existing = db.query(UserLanguage).filter(
        UserLanguage.user_id == current_user.id, UserLanguage.language == data.language
    ).first()
    if existing:
        return {"id": existing.id, "language": existing.language, "proficiency": existing.proficiency}
    item = UserLanguage(user_id=current_user.id, language=data.language, proficiency=data.proficiency or "conversational")
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"id": item.id, "language": item.language, "proficiency": item.proficiency}
