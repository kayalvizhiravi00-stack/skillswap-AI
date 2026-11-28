from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import RoadmapCreate

router = APIRouter()


@router.post("/roadmaps")
def create_roadmap(data: RoadmapCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Roadmap, RoadmapMilestone, Skill
    from app.ai.roadmap_generator import generate_roadmap
    from app.core.config import settings

    skill = None
    if data.skill_id:
        skill = db.query(Skill).filter(Skill.id == data.skill_id).first()

    skill_name = data.skill_name or (skill.name if skill else "Unknown Skill")

    milestones_data = generate_roadmap(
        skill_name=skill_name,
        current_level=data.current_level,
        target_level=data.target_level,
        duration_weeks=data.duration_weeks,
        learning_goal=data.learning_goal,
        api_key=settings.GEMINI_API_KEY,
    )

    roadmap = Roadmap(
        user_id=current_user.id,
        skill_id=data.skill_id,
        skill_name=skill_name,
        title=f"{skill_name} — {data.current_level} to {data.target_level} Roadmap",
        current_level=data.current_level,
        target_level=data.target_level,
        duration_weeks=data.duration_weeks,
        learning_goal=data.learning_goal,
    )
    db.add(roadmap)
    db.flush()

    milestones = []
    for m in milestones_data:
        milestone = RoadmapMilestone(
            roadmap_id=roadmap.id,
            week_number=m["week_number"],
            title=m["title"],
            description=m["description"],
            topics=m.get("topics", []),
            activities=m.get("activities", []),
            mini_project=m.get("mini_project"),
        )
        db.add(milestone)
        milestones.append(milestone)

    db.commit()
    db.refresh(roadmap)
    for m in milestones:
        db.refresh(m)

    return {
        "id": roadmap.id, "title": roadmap.title, "skill_name": skill_name,
        "current_level": roadmap.current_level, "target_level": roadmap.target_level,
        "duration_weeks": roadmap.duration_weeks, "learning_goal": roadmap.learning_goal,
        "created_at": roadmap.created_at,
        "milestones": [
            {"id": m.id, "week_number": m.week_number, "title": m.title,
             "description": m.description, "topics": m.topics, "activities": m.activities,
             "mini_project": m.mini_project, "is_completed": m.is_completed}
            for m in milestones
        ]
    }


@router.get("/roadmaps")
def list_roadmaps(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Roadmap
    roadmaps = db.query(Roadmap).filter(Roadmap.user_id == current_user.id).order_by(Roadmap.created_at.desc()).all()
    return [{"id": r.id, "title": r.title, "skill_name": r.skill_name,
             "current_level": r.current_level, "target_level": r.target_level,
             "duration_weeks": r.duration_weeks, "is_active": r.is_active,
             "created_at": r.created_at} for r in roadmaps]


@router.get("/roadmaps/{roadmap_id}")
def get_roadmap(roadmap_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Roadmap, RoadmapMilestone
    roadmap = db.query(Roadmap).filter(Roadmap.id == roadmap_id, Roadmap.user_id == current_user.id).first()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    milestones = db.query(RoadmapMilestone).filter(RoadmapMilestone.roadmap_id == roadmap_id).order_by(RoadmapMilestone.week_number).all()
    return {
        "id": roadmap.id, "title": roadmap.title, "skill_name": roadmap.skill_name,
        "current_level": roadmap.current_level, "target_level": roadmap.target_level,
        "duration_weeks": roadmap.duration_weeks, "learning_goal": roadmap.learning_goal,
        "is_active": roadmap.is_active, "created_at": roadmap.created_at,
        "milestones": [
            {"id": m.id, "week_number": m.week_number, "title": m.title,
             "description": m.description, "topics": m.topics, "activities": m.activities,
             "mini_project": m.mini_project, "is_completed": m.is_completed, "completed_at": m.completed_at}
            for m in milestones
        ]
    }


@router.put("/roadmaps/{roadmap_id}/milestones/{milestone_id}/complete")
def complete_milestone(roadmap_id: int, milestone_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Roadmap, RoadmapMilestone
    roadmap = db.query(Roadmap).filter(Roadmap.id == roadmap_id, Roadmap.user_id == current_user.id).first()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    milestone = db.query(RoadmapMilestone).filter(
        RoadmapMilestone.id == milestone_id, RoadmapMilestone.roadmap_id == roadmap_id
    ).first()
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    milestone.is_completed = not milestone.is_completed
    milestone.completed_at = datetime.now(timezone.utc) if milestone.is_completed else None
    db.commit()
    return {"id": milestone.id, "is_completed": milestone.is_completed, "completed_at": milestone.completed_at}
