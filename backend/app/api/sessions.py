from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import SessionCreate

router = APIRouter()


def _serialize_session(sess, db):
    from app.models.models import User, Skill
    teacher = db.query(User).filter(User.id == sess.teacher_id).first()
    learner = db.query(User).filter(User.id == sess.learner_id).first()
    skill = db.query(Skill).filter(Skill.id == sess.skill_id).first()
    return {
        "id": sess.id, "status": sess.status, "title": sess.title,
        "description": sess.description, "scheduled_at": sess.scheduled_at,
        "duration_minutes": sess.duration_minutes, "meeting_link": sess.meeting_link,
        "credit_awarded": sess.credit_awarded, "created_at": sess.created_at,
        "teacher": {"id": teacher.id, "full_name": teacher.full_name, "profile_image": teacher.profile_image} if teacher else None,
        "learner": {"id": learner.id, "full_name": learner.full_name, "profile_image": learner.profile_image} if learner else None,
        "skill": {"id": skill.id, "name": skill.name} if skill else None,
    }


@router.post("/sessions")
def create_session(data: SessionCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import LearningSession, User
    learner = db.query(User).filter(User.id == data.learner_id, User.is_active == True).first()
    if not learner:
        raise HTTPException(status_code=404, detail="Learner not found")
    if data.learner_id == current_user.id:
        raise HTTPException(status_code=400, detail="Teacher and learner cannot be the same person")
    sess = LearningSession(
        teacher_id=current_user.id, learner_id=data.learner_id,
        skill_id=data.skill_id, title=data.title, description=data.description,
        scheduled_at=data.scheduled_at, duration_minutes=data.duration_minutes or 60,
        meeting_link=data.meeting_link,
    )
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return _serialize_session(sess, db)


@router.get("/sessions")
def list_sessions(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import LearningSession
    sessions = db.query(LearningSession).filter(
        (LearningSession.teacher_id == current_user.id) | (LearningSession.learner_id == current_user.id)
    ).order_by(LearningSession.scheduled_at.desc()).all()
    return [_serialize_session(s, db) for s in sessions]


@router.get("/sessions/{sess_id}")
def get_session(sess_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import LearningSession
    sess = db.query(LearningSession).filter(LearningSession.id == sess_id).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    if current_user.id not in (sess.teacher_id, sess.learner_id):
        raise HTTPException(status_code=403, detail="Access denied")
    return _serialize_session(sess, db)


@router.put("/sessions/{sess_id}/accept")
def accept_session(sess_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import LearningSession
    sess = db.query(LearningSession).filter(LearningSession.id == sess_id).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    if sess.learner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the learner can accept")
    if sess.status != "proposed":
        raise HTTPException(status_code=400, detail=f"Session is already {sess.status}")
    sess.status = "accepted"
    sess.updated_at = datetime.now(timezone.utc)
    db.commit()
    return _serialize_session(sess, db)


@router.put("/sessions/{sess_id}/complete")
def complete_session(sess_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import LearningSession, TimeCreditTransaction, LearningProgress
    sess = db.query(LearningSession).filter(LearningSession.id == sess_id).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    if current_user.id not in (sess.teacher_id, sess.learner_id):
        raise HTTPException(status_code=403, detail="Access denied")
    if sess.status not in ("accepted", "proposed"):
        raise HTTPException(status_code=400, detail=f"Session is already {sess.status}")
    sess.status = "completed"
    sess.updated_at = datetime.now(timezone.utc)
    # Award time credits if not already done
    if not sess.credit_awarded:
        hours = sess.duration_minutes / 60.0
        credits = max(1, round(hours))
        teacher = db.query(__import__('app.models.models', fromlist=['User']).User).filter_by(id=sess.teacher_id).first()
        if teacher:
            teacher.time_credits = (teacher.time_credits or 0) + credits
        txn = TimeCreditTransaction(
            user_id=sess.teacher_id, session_id=sess.id,
            amount=credits, transaction_type="credit",
            description=f"Teaching credit for session: {sess.title}",
        )
        db.add(txn)
        # Record progress
        progress_teacher = LearningProgress(
            user_id=sess.teacher_id, skill_id=sess.skill_id,
            session_type="teaching", hours_spent=round(hours, 2),
        )
        progress_learner = LearningProgress(
            user_id=sess.learner_id, skill_id=sess.skill_id,
            session_type="learning", hours_spent=round(hours, 2),
        )
        db.add_all([progress_teacher, progress_learner])
        sess.credit_awarded = True
    db.commit()
    return _serialize_session(sess, db)


@router.put("/sessions/{sess_id}/cancel")
def cancel_session(sess_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import LearningSession
    sess = db.query(LearningSession).filter(LearningSession.id == sess_id).first()
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    if current_user.id not in (sess.teacher_id, sess.learner_id):
        raise HTTPException(status_code=403, detail="Access denied")
    if sess.status == "completed":
        raise HTTPException(status_code=400, detail="Cannot cancel a completed session")
    sess.status = "cancelled"
    sess.updated_at = datetime.now(timezone.utc)
    db.commit()
    return _serialize_session(sess, db)
