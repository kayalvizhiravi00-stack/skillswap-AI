import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import UserResponse, UserUpdate
from app.core.config import settings

router = APIRouter()


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import User
    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/me", response_model=UserResponse)
def update_profile(update_data: UserUpdate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from datetime import datetime, timezone
    for field, value in update_data.model_dump(exclude_none=True).items():
        setattr(current_user, field, value)
    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/users/me/avatar")
def upload_avatar(file: UploadFile = File(...), db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    allowed = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only image files are allowed (JPEG, PNG, WebP, GIF)")
    content = file.file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"avatar_{current_user.id}_{uuid.uuid4().hex[:8]}.{ext}"
    upload_dir = os.path.join(settings.UPLOAD_DIR, "avatars")
    os.makedirs(upload_dir, exist_ok=True)
    path = os.path.join(upload_dir, filename)
    with open(path, "wb") as f:
        f.write(content)
    current_user.profile_image = f"/uploads/avatars/{filename}"
    db.commit()
    return {"profile_image": current_user.profile_image}


@router.get("/users/me/notifications")
def get_notifications(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Notification
    notifs = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(Notification.created_at.desc()).limit(50).all()
    return [{"id": n.id, "type": n.type, "title": n.title, "message": n.message,
             "is_read": n.is_read, "created_at": n.created_at} for n in notifs]


@router.put("/users/me/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Notification
    notif = db.query(Notification).filter(
        Notification.id == notif_id, Notification.user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"message": "Marked as read"}


@router.get("/users/me/stats")
def get_my_stats(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import (UserTeachingSkill, UserLearningSkill, Match,
                                    LearningSession, LearningProgress, Notification)
    teaching_count = db.query(func.count(UserTeachingSkill.id)).filter(
        UserTeachingSkill.user_id == current_user.id).scalar()
    learning_count = db.query(func.count(UserLearningSkill.id)).filter(
        UserLearningSkill.user_id == current_user.id).scalar()
    matches_count = db.query(func.count(Match.id)).filter(
        (Match.user1_id == current_user.id) | (Match.user2_id == current_user.id)).scalar()
    unread_notifs = db.query(func.count(Notification.id)).filter(
        Notification.user_id == current_user.id, Notification.is_read == False).scalar()
    return {
        "teaching_skills": teaching_count,
        "learning_skills": learning_count,
        "matches": matches_count,
        "time_credits": current_user.time_credits,
        "unread_notifications": unread_notifs,
    }
