from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import ExchangeRequestCreate

router = APIRouter()


def _serialize_request(req, db):
    from app.models.models import User, Skill
    sender = db.query(User).filter(User.id == req.sender_id).first()
    receiver = db.query(User).filter(User.id == req.receiver_id).first()
    sender_skill = db.query(Skill).filter(Skill.id == req.sender_skill_id).first() if req.sender_skill_id else None
    receiver_skill = db.query(Skill).filter(Skill.id == req.receiver_skill_id).first() if req.receiver_skill_id else None
    return {
        "id": req.id, "status": req.status, "message": req.message,
        "created_at": req.created_at, "updated_at": req.updated_at,
        "sender": {"id": sender.id, "full_name": sender.full_name, "profile_image": sender.profile_image} if sender else None,
        "receiver": {"id": receiver.id, "full_name": receiver.full_name, "profile_image": receiver.profile_image} if receiver else None,
        "sender_skill": {"id": sender_skill.id, "name": sender_skill.name} if sender_skill else None,
        "receiver_skill": {"id": receiver_skill.id, "name": receiver_skill.name} if receiver_skill else None,
    }


@router.post("/exchange-requests")
def send_request(data: ExchangeRequestCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest, User, Notification
    if data.receiver_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot send request to yourself")
    receiver = db.query(User).filter(User.id == data.receiver_id, User.is_active == True).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
    existing = db.query(ExchangeRequest).filter(
        ExchangeRequest.sender_id == current_user.id,
        ExchangeRequest.receiver_id == data.receiver_id,
        ExchangeRequest.status == "pending"
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="A pending request already exists")
    req = ExchangeRequest(
        sender_id=current_user.id, receiver_id=data.receiver_id,
        sender_skill_id=data.sender_skill_id, receiver_skill_id=data.receiver_skill_id,
        message=data.message,
    )
    db.add(req)
    db.flush()
    notif = Notification(
        user_id=data.receiver_id, type="exchange_request",
        title="New Exchange Request",
        message=f"{current_user.full_name} wants to exchange skills with you!",
        related_id=req.id,
    )
    db.add(notif)
    db.commit()
    db.refresh(req)
    return _serialize_request(req, db)


@router.get("/exchange-requests")
def get_received(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest
    reqs = db.query(ExchangeRequest).filter(ExchangeRequest.receiver_id == current_user.id).order_by(ExchangeRequest.created_at.desc()).all()
    return [_serialize_request(r, db) for r in reqs]


@router.get("/exchange-requests/sent")
def get_sent(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest
    reqs = db.query(ExchangeRequest).filter(ExchangeRequest.sender_id == current_user.id).order_by(ExchangeRequest.created_at.desc()).all()
    return [_serialize_request(r, db) for r in reqs]


@router.get("/exchange-requests/accepted")
def get_accepted(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest
    reqs = db.query(ExchangeRequest).filter(
        (ExchangeRequest.sender_id == current_user.id) | (ExchangeRequest.receiver_id == current_user.id),
        ExchangeRequest.status == "accepted"
    ).order_by(ExchangeRequest.updated_at.desc()).all()
    return [_serialize_request(r, db) for r in reqs]


@router.put("/exchange-requests/{req_id}/accept")
def accept_request(req_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest, Notification
    req = db.query(ExchangeRequest).filter(ExchangeRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.receiver_id != current_user.id:
        raise HTTPException(status_code=403, detail="You cannot accept this request")
    if req.status != "pending":
        raise HTTPException(status_code=400, detail=f"Request is already {req.status}")
    req.status = "accepted"
    req.updated_at = datetime.now(timezone.utc)
    notif = Notification(
        user_id=req.sender_id, type="exchange_accepted",
        title="Exchange Request Accepted",
        message=f"{current_user.full_name} accepted your skill exchange request!",
        related_id=req.id,
    )
    db.add(notif)
    db.commit()
    db.refresh(req)
    return _serialize_request(req, db)


@router.put("/exchange-requests/{req_id}/reject")
def reject_request(req_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest
    req = db.query(ExchangeRequest).filter(ExchangeRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.receiver_id != current_user.id:
        raise HTTPException(status_code=403, detail="You cannot reject this request")
    if req.status != "pending":
        raise HTTPException(status_code=400, detail=f"Request is already {req.status}")
    req.status = "rejected"
    req.updated_at = datetime.now(timezone.utc)
    db.commit()
    return _serialize_request(req, db)


@router.put("/exchange-requests/{req_id}/cancel")
def cancel_request(req_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import ExchangeRequest
    req = db.query(ExchangeRequest).filter(ExchangeRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if req.sender_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the sender can cancel")
    if req.status not in ("pending",):
        raise HTTPException(status_code=400, detail=f"Cannot cancel a {req.status} request")
    req.status = "cancelled"
    req.updated_at = datetime.now(timezone.utc)
    db.commit()
    return _serialize_request(req, db)
