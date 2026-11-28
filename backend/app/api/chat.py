import json
import asyncio
from typing import Dict, Set
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.core.security import decode_token

router = APIRouter()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active: Dict[int, Set[WebSocket]] = {}

    async def connect(self, conv_id: int, ws: WebSocket):
        await ws.accept()
        self.active.setdefault(conv_id, set()).add(ws)

    def disconnect(self, conv_id: int, ws: WebSocket):
        if conv_id in self.active:
            self.active[conv_id].discard(ws)

    async def broadcast(self, conv_id: int, message: dict, exclude: WebSocket = None):
        for ws in list(self.active.get(conv_id, set())):
            if ws != exclude:
                try:
                    await ws.send_json(message)
                except Exception:
                    pass

manager = ConnectionManager()


def _get_or_create_conversation(user1_id: int, user2_id: int, db: Session):
    from app.models.models import Conversation
    p1, p2 = min(user1_id, user2_id), max(user1_id, user2_id)
    conv = db.query(Conversation).filter(
        Conversation.participant1_id == p1, Conversation.participant2_id == p2
    ).first()
    if not conv:
        conv = Conversation(participant1_id=p1, participant2_id=p2)
        db.add(conv)
        db.commit()
        db.refresh(conv)
    return conv


@router.get("/conversations")
def list_conversations(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Conversation, Message, User
    convs = db.query(Conversation).filter(
        (Conversation.participant1_id == current_user.id) | (Conversation.participant2_id == current_user.id)
    ).order_by(Conversation.last_message_at.desc()).all()
    result = []
    for conv in convs:
        other_id = conv.participant2_id if conv.participant1_id == current_user.id else conv.participant1_id
        other = db.query(User).filter(User.id == other_id).first()
        last_msg = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.created_at.desc()).first()
        unread = db.query(Message).filter(
            Message.conversation_id == conv.id,
            Message.sender_id != current_user.id,
            Message.is_read == False
        ).count()
        result.append({
            "id": conv.id,
            "other_user": {"id": other.id, "full_name": other.full_name, "profile_image": other.profile_image} if other else None,
            "last_message": {"content": last_msg.content, "created_at": last_msg.created_at, "sender_id": last_msg.sender_id} if last_msg else None,
            "unread_count": unread,
        })
    return result


@router.post("/conversations/{other_user_id}")
def start_conversation(other_user_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import User
    other = db.query(User).filter(User.id == other_user_id, User.is_active == True).first()
    if not other:
        raise HTTPException(status_code=404, detail="User not found")
    if other_user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot start a conversation with yourself")
    conv = _get_or_create_conversation(current_user.id, other_user_id, db)
    return {"id": conv.id, "other_user": {"id": other.id, "full_name": other.full_name, "profile_image": other.profile_image}}


@router.get("/conversations/{conv_id}/messages")
def get_messages(conv_id: int, skip: int = 0, limit: int = 50, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Conversation, Message
    conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if current_user.id not in (conv.participant1_id, conv.participant2_id):
        raise HTTPException(status_code=403, detail="Access denied")
    # Mark unread as read
    db.query(Message).filter(
        Message.conversation_id == conv_id,
        Message.sender_id != current_user.id,
        Message.is_read == False
    ).update({"is_read": True})
    db.commit()
    msgs = db.query(Message).filter(Message.conversation_id == conv_id).order_by(Message.created_at.asc()).offset(skip).limit(limit).all()
    return [{"id": m.id, "sender_id": m.sender_id, "content": m.content, "is_read": m.is_read, "created_at": m.created_at} for m in msgs]


@router.post("/conversations/{conv_id}/messages")
def send_message_rest(conv_id: int, body: dict, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Conversation, Message
    conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if current_user.id not in (conv.participant1_id, conv.participant2_id):
        raise HTTPException(status_code=403, detail="Access denied")
    content = body.get("content", "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    msg = Message(conversation_id=conv_id, sender_id=current_user.id, content=content)
    db.add(msg)
    conv.last_message_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(msg)
    return {"id": msg.id, "sender_id": msg.sender_id, "content": msg.content, "is_read": msg.is_read, "created_at": msg.created_at}


@router.websocket("/ws/chat/{conv_id}")
async def websocket_chat(
    conv_id: int,
    ws: WebSocket,
    token: str = Query(...),
):
    from app.database.base import SessionLocal
    from app.models.models import Conversation, Message, User
    # Authenticate
    payload = decode_token(token)
    if not payload:
        await ws.close(code=1008)
        return
    user_id = int(payload.get("sub", 0))
    db = SessionLocal()
    try:
        conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
        if not conv or user_id not in (conv.participant1_id, conv.participant2_id):
            await ws.close(code=1008)
            return
        await manager.connect(conv_id, ws)
        try:
            while True:
                data = await ws.receive_text()
                try:
                    body = json.loads(data)
                    content = body.get("content", "").strip()
                    if not content:
                        continue
                    msg = Message(conversation_id=conv_id, sender_id=user_id, content=content)
                    db.add(msg)
                    conv.last_message_at = datetime.now(timezone.utc)
                    db.commit()
                    db.refresh(msg)
                    await manager.broadcast(conv_id, {
                        "id": msg.id, "sender_id": msg.sender_id,
                        "content": msg.content, "created_at": str(msg.created_at),
                    })
                except json.JSONDecodeError:
                    pass
        except WebSocketDisconnect:
            manager.disconnect(conv_id, ws)
    finally:
        db.close()
