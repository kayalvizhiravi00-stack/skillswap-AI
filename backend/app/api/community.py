from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timezone
from typing import Optional
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import PostCreate, CommentCreate

router = APIRouter()


def _serialize_post(post, current_user_id: int, db):
    from app.models.models import User, PostLike, Comment
    author = db.query(User).filter(User.id == post.author_id).first()
    liked = db.query(PostLike).filter(
        PostLike.post_id == post.id, PostLike.user_id == current_user_id
    ).first() is not None
    comment_count = db.query(func.count(Comment.id)).filter(
        Comment.post_id == post.id, Comment.is_active == True
    ).scalar()
    return {
        "id": post.id, "title": post.title, "content": post.content,
        "category": post.category, "tags": post.tags, "likes_count": post.likes_count,
        "created_at": post.created_at, "updated_at": post.updated_at,
        "is_liked_by_me": liked, "comment_count": comment_count,
        "author": {"id": author.id, "full_name": author.full_name, "profile_image": author.profile_image} if author else None,
    }


@router.get("/community/posts")
def list_posts(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    skip: int = 0, limit: int = 20,
    db: Session = Depends(get_db), current_user=Depends(get_current_user)
):
    from app.models.models import CommunityPost
    q = db.query(CommunityPost).filter(CommunityPost.is_active == True)
    if search:
        q = q.filter(CommunityPost.title.ilike(f"%{search}%") | CommunityPost.content.ilike(f"%{search}%"))
    if category:
        q = q.filter(CommunityPost.category == category)
    posts = q.order_by(CommunityPost.created_at.desc()).offset(skip).limit(limit).all()
    return [_serialize_post(p, current_user.id, db) for p in posts]


@router.post("/community/posts")
def create_post(data: PostCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import CommunityPost
    post = CommunityPost(
        author_id=current_user.id, title=data.title, content=data.content,
        category=data.category or "General", tags=data.tags or [],
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return _serialize_post(post, current_user.id, db)


@router.get("/community/posts/{post_id}")
def get_post(post_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import CommunityPost, Comment, User
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id, CommunityPost.is_active == True).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    data = _serialize_post(post, current_user.id, db)
    comments = db.query(Comment).filter(Comment.post_id == post_id, Comment.is_active == True).order_by(Comment.created_at).all()
    data["comments"] = [
        {"id": c.id, "content": c.content, "created_at": c.created_at,
         "author": {"id": db.query(User).filter(User.id == c.author_id).first().id,
                    "full_name": db.query(User).filter(User.id == c.author_id).first().full_name,
                    "profile_image": db.query(User).filter(User.id == c.author_id).first().profile_image} if db.query(User).filter(User.id == c.author_id).first() else None}
        for c in comments
    ]
    return data


@router.post("/community/posts/{post_id}/like")
def toggle_like(post_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import CommunityPost, PostLike
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id, CommunityPost.is_active == True).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    existing = db.query(PostLike).filter(PostLike.post_id == post_id, PostLike.user_id == current_user.id).first()
    if existing:
        db.delete(existing)
        post.likes_count = max(0, post.likes_count - 1)
        liked = False
    else:
        like = PostLike(post_id=post_id, user_id=current_user.id)
        db.add(like)
        post.likes_count += 1
        liked = True
    db.commit()
    return {"liked": liked, "likes_count": post.likes_count}


@router.post("/community/posts/{post_id}/comments")
def add_comment(post_id: int, data: CommentCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import CommunityPost, Comment
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id, CommunityPost.is_active == True).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    comment = Comment(post_id=post_id, author_id=current_user.id, content=data.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return {"id": comment.id, "content": comment.content, "created_at": comment.created_at,
            "author": {"id": current_user.id, "full_name": current_user.full_name, "profile_image": current_user.profile_image}}


@router.post("/community/posts/{post_id}/report")
def report_post(post_id: int, body: dict, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import CommunityPost, Report
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    report = Report(
        reporter_id=current_user.id, post_id=post_id,
        reported_user_id=post.author_id,
        reason=body.get("reason", "other"),
        description=body.get("description", ""),
    )
    db.add(report)
    db.commit()
    return {"message": "Report submitted. Our team will review it."}


@router.delete("/community/posts/{post_id}")
def delete_post(post_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import CommunityPost
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.author_id != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Permission denied")
    post.is_active = False
    db.commit()
    return {"message": "Post deleted"}
