from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.base import get_db
from app.core.dependencies import get_admin_user

router = APIRouter()


@router.get("/admin/stats")
def admin_stats(db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import User, Skill, ExchangeRequest, LearningSession, CommunityPost, Report
    return {
        "total_users": db.query(func.count(User.id)).scalar(),
        "active_users": db.query(func.count(User.id)).filter(User.is_active == True).scalar(),
        "total_skills": db.query(func.count(Skill.id)).scalar(),
        "total_exchange_requests": db.query(func.count(ExchangeRequest.id)).scalar(),
        "pending_requests": db.query(func.count(ExchangeRequest.id)).filter(ExchangeRequest.status == "pending").scalar(),
        "accepted_requests": db.query(func.count(ExchangeRequest.id)).filter(ExchangeRequest.status == "accepted").scalar(),
        "total_sessions": db.query(func.count(LearningSession.id)).scalar(),
        "completed_sessions": db.query(func.count(LearningSession.id)).filter(LearningSession.status == "completed").scalar(),
        "total_posts": db.query(func.count(CommunityPost.id)).filter(CommunityPost.is_active == True).scalar(),
        "pending_reports": db.query(func.count(Report.id)).filter(Report.status == "pending").scalar(),
    }


@router.get("/admin/users")
def list_users(skip: int = 0, limit: int = 50, db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import User
    users = db.query(User).order_by(User.created_at.desc()).offset(skip).limit(limit).all()
    return [{"id": u.id, "email": u.email, "full_name": u.full_name, "is_active": u.is_active,
             "is_admin": u.is_admin, "time_credits": u.time_credits, "created_at": u.created_at,
             "last_active": u.last_active} for u in users]


@router.put("/admin/users/{user_id}/toggle-active")
def toggle_user(user_id: int, db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import User
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own account")
    user.is_active = not user.is_active
    db.commit()
    return {"id": user.id, "is_active": user.is_active}


@router.get("/admin/reports")
def list_reports(status: str = None, db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import Report, User
    q = db.query(Report)
    if status:
        q = q.filter(Report.status == status)
    reports = q.order_by(Report.created_at.desc()).all()
    result = []
    for r in reports:
        reporter = db.query(User).filter(User.id == r.reporter_id).first()
        reported = db.query(User).filter(User.id == r.reported_user_id).first() if r.reported_user_id else None
        result.append({
            "id": r.id, "reason": r.reason, "description": r.description,
            "status": r.status, "admin_notes": r.admin_notes, "created_at": r.created_at,
            "reporter": {"id": reporter.id, "full_name": reporter.full_name} if reporter else None,
            "reported_user": {"id": reported.id, "full_name": reported.full_name} if reported else None,
            "post_id": r.post_id,
        })
    return result


@router.put("/admin/reports/{report_id}/resolve")
def resolve_report(report_id: int, body: dict = None, db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import Report
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = "resolved"
    report.admin_notes = (body or {}).get("admin_notes", "")
    db.commit()
    return {"id": report.id, "status": report.status}


@router.get("/admin/time-credits")
def list_credits(db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import TimeCreditTransaction, User
    txns = db.query(TimeCreditTransaction).order_by(TimeCreditTransaction.created_at.desc()).limit(200).all()
    result = []
    for t in txns:
        user = db.query(User).filter(User.id == t.user_id).first()
        result.append({
            "id": t.id, "amount": t.amount, "transaction_type": t.transaction_type,
            "description": t.description, "created_at": t.created_at, "session_id": t.session_id,
            "user": {"id": user.id, "full_name": user.full_name, "email": user.email} if user else None,
        })
    return result


@router.post("/admin/time-credits/adjust")
def adjust_credits(body: dict, db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    from app.models.models import User, TimeCreditTransaction
    user_id = body.get("user_id")
    amount = body.get("amount", 0)
    reason = body.get("reason", "Admin adjustment")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    t_type = "credit" if amount > 0 else "debit"
    new_balance = user.time_credits + amount
    if new_balance < 0:
        raise HTTPException(status_code=400, detail="Cannot reduce balance below zero")
    user.time_credits = new_balance
    txn = TimeCreditTransaction(
        user_id=user_id, amount=abs(amount), transaction_type=t_type, description=reason
    )
    db.add(txn)
    db.commit()
    return {"user_id": user_id, "new_balance": user.time_credits}
