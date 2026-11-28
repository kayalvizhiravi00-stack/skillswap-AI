"""
Learning Progress Analyzer for SkillSwap AI.
Analyzes actual DB records to provide progress insights, never fabricates data.
"""

import logging
from typing import Dict, Any, List
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.models import (
    LearningProgress, LearningSession, Assessment, Roadmap, RoadmapMilestone,
    SessionStatus, User
)

logger = logging.getLogger(__name__)


def analyze_progress(user_id: int, db: Session) -> Dict[str, Any]:
    """
    Analyze a user's learning progress from actual database records.

    Returns:
        dict with:
        - total_teaching_hours: float
        - total_learning_hours: float
        - completed_sessions: int
        - upcoming_sessions: int
        - assessment_scores: list of dicts
        - weekly_activity: list (last 8 weeks)
        - monthly_progress: list (last 6 months)
        - streak_days: int
        - recommendations: list of strings
    """
    now = datetime.now(timezone.utc)

    # ── Teaching hours ──────────────────────────────────────────────
    teaching_hours_result = db.query(func.sum(LearningProgress.hours_spent)).filter(
        LearningProgress.user_id == user_id,
        LearningProgress.session_type == "teaching"
    ).scalar()
    total_teaching_hours = float(teaching_hours_result or 0.0)

    # Also count from completed sessions where user was teacher
    teaching_sessions_hours = db.query(
        func.sum(LearningSession.duration_minutes)
    ).filter(
        LearningSession.teacher_id == user_id,
        LearningSession.status == SessionStatus.completed
    ).scalar()
    if teaching_sessions_hours:
        total_teaching_hours += float(teaching_sessions_hours) / 60.0

    # ── Learning hours ──────────────────────────────────────────────
    learning_hours_result = db.query(func.sum(LearningProgress.hours_spent)).filter(
        LearningProgress.user_id == user_id,
        LearningProgress.session_type == "learning"
    ).scalar()
    total_learning_hours = float(learning_hours_result or 0.0)

    # Also count from completed sessions where user was learner
    learner_sessions_hours = db.query(
        func.sum(LearningSession.duration_minutes)
    ).filter(
        LearningSession.learner_id == user_id,
        LearningSession.status == SessionStatus.completed
    ).scalar()
    if learner_sessions_hours:
        total_learning_hours += float(learner_sessions_hours) / 60.0

    # ── Sessions ────────────────────────────────────────────────────
    completed_sessions = db.query(LearningSession).filter(
        (LearningSession.teacher_id == user_id) | (LearningSession.learner_id == user_id),
        LearningSession.status == SessionStatus.completed
    ).count()

    upcoming_sessions = db.query(LearningSession).filter(
        (LearningSession.teacher_id == user_id) | (LearningSession.learner_id == user_id),
        LearningSession.status.in_([SessionStatus.proposed, SessionStatus.accepted]),
        LearningSession.scheduled_at > now
    ).count()

    # ── Assessment scores ───────────────────────────────────────────
    assessments = db.query(Assessment).filter(Assessment.user_id == user_id).all()
    assessment_scores = []
    for a in assessments:
        from app.models.models import Skill
        skill = db.query(Skill).filter(Skill.id == a.skill_id).first()
        assessment_scores.append({
            "skill_name": skill.name if skill else f"Skill {a.skill_id}",
            "level": a.level,
            "score_percent": a.score_percent,
            "estimated_level": a.estimated_level,
            "date": a.created_at.isoformat() if a.created_at else None,
        })

    # ── Weekly activity (last 8 weeks) ──────────────────────────────
    weekly_activity = []
    for w in range(7, -1, -1):
        week_start = now - timedelta(weeks=w + 1)
        week_end = now - timedelta(weeks=w)
        week_label = week_start.strftime("%b %d")

        # Count sessions in this week
        sessions_in_week = db.query(LearningSession).filter(
            (LearningSession.teacher_id == user_id) | (LearningSession.learner_id == user_id),
            LearningSession.scheduled_at >= week_start,
            LearningSession.scheduled_at < week_end,
            LearningSession.status == SessionStatus.completed
        ).count()

        # Sum progress hours
        hours_in_week = db.query(func.sum(LearningProgress.hours_spent)).filter(
            LearningProgress.user_id == user_id,
            LearningProgress.recorded_at >= week_start,
            LearningProgress.recorded_at < week_end
        ).scalar() or 0.0

        weekly_activity.append({
            "week": week_label,
            "sessions": sessions_in_week,
            "hours": round(float(hours_in_week), 1),
        })

    # ── Monthly progress (last 6 months) ───────────────────────────
    monthly_progress = []
    for m in range(5, -1, -1):
        month_start = (now.replace(day=1) - timedelta(days=1)).replace(day=1) if m == 0 else \
                       _months_ago(now, m)
        month_end = _months_ago(now, m - 1) if m > 0 else now
        month_label = month_start.strftime("%b %Y")

        sessions_in_month = db.query(LearningSession).filter(
            (LearningSession.teacher_id == user_id) | (LearningSession.learner_id == user_id),
            LearningSession.scheduled_at >= month_start,
            LearningSession.scheduled_at < month_end,
            LearningSession.status == SessionStatus.completed
        ).count()

        monthly_progress.append({
            "month": month_label,
            "sessions": sessions_in_month,
        })

    # ── Streak calculation ──────────────────────────────────────────
    streak_days = _calculate_streak(user_id, db, now)

    # ── Recommendations ─────────────────────────────────────────────
    recommendations = _generate_recommendations(
        user_id=user_id,
        total_teaching_hours=total_teaching_hours,
        total_learning_hours=total_learning_hours,
        completed_sessions=completed_sessions,
        upcoming_sessions=upcoming_sessions,
        assessment_scores=assessment_scores,
        streak_days=streak_days,
        db=db,
    )

    return {
        "total_teaching_hours": round(total_teaching_hours, 1),
        "total_learning_hours": round(total_learning_hours, 1),
        "completed_sessions": completed_sessions,
        "upcoming_sessions": upcoming_sessions,
        "assessment_scores": assessment_scores,
        "weekly_activity": weekly_activity,
        "monthly_progress": monthly_progress,
        "streak_days": streak_days,
        "recommendations": recommendations,
    }


def _months_ago(dt: datetime, months: int) -> datetime:
    """Return a datetime approximately N months ago."""
    month = dt.month - months
    year = dt.year
    while month <= 0:
        month += 12
        year -= 1
    try:
        return dt.replace(year=year, month=month, day=1)
    except ValueError:
        return dt.replace(year=year, month=month, day=1)


def _calculate_streak(user_id: int, db: Session, now: datetime) -> int:
    """
    Calculate consecutive days of activity (sessions or progress logged).
    """
    streak = 0
    check_date = now.date()

    for _ in range(365):  # max 1 year streak check
        day_start = datetime.combine(check_date, datetime.min.time()).replace(tzinfo=timezone.utc)
        day_end = day_start + timedelta(days=1)

        had_activity = db.query(LearningSession).filter(
            (LearningSession.teacher_id == user_id) | (LearningSession.learner_id == user_id),
            LearningSession.scheduled_at >= day_start,
            LearningSession.scheduled_at < day_end,
            LearningSession.status == SessionStatus.completed
        ).first()

        if not had_activity:
            had_progress = db.query(LearningProgress).filter(
                LearningProgress.user_id == user_id,
                LearningProgress.recorded_at >= day_start,
                LearningProgress.recorded_at < day_end
            ).first()
            if not had_progress:
                break

        streak += 1
        check_date -= timedelta(days=1)

    return streak


def _generate_recommendations(
    user_id: int,
    total_teaching_hours: float,
    total_learning_hours: float,
    completed_sessions: int,
    upcoming_sessions: int,
    assessment_scores: list,
    streak_days: int,
    db: Session,
) -> List[str]:
    """Generate actionable recommendations based on user data."""
    recs = []

    if completed_sessions == 0:
        recs.append("You haven't completed any sessions yet. Book your first skill exchange session today!")
    elif completed_sessions < 5:
        recs.append(f"You've completed {completed_sessions} session(s). Try to reach 10 sessions to build momentum!")

    if upcoming_sessions == 0:
        recs.append("No upcoming sessions scheduled. Find a match and schedule a session to keep learning!")

    if total_learning_hours < 5:
        recs.append("Consider logging more learning hours. Even 30 minutes a day adds up quickly!")

    if total_teaching_hours > total_learning_hours * 2:
        recs.append("You're teaching a lot — great! Make sure to also schedule time for your own learning goals.")
    elif total_learning_hours > total_teaching_hours * 2 and total_teaching_hours > 0:
        recs.append("You're learning actively — consider sharing your knowledge by offering to teach others!")

    if streak_days >= 7:
        recs.append(f"🔥 Excellent! You have a {streak_days}-day activity streak. Keep it going!")
    elif streak_days == 0:
        recs.append("Start your learning streak by completing a session or logging progress today!")

    # Check for assessments
    if not assessment_scores:
        recs.append("Take a skill assessment to identify your current level and get personalized recommendations.")

    # Check roadmaps
    active_roadmaps = db.query(Roadmap).filter(
        Roadmap.user_id == user_id, Roadmap.is_active == True
    ).count()
    if active_roadmaps == 0:
        recs.append("Generate a personalized learning roadmap to structure your skill development journey.")

    # Check milestones
    pending_milestones = db.query(RoadmapMilestone).join(Roadmap).filter(
        Roadmap.user_id == user_id,
        RoadmapMilestone.is_completed == False,
        Roadmap.is_active == True,
    ).count()
    if pending_milestones > 0:
        recs.append(f"You have {pending_milestones} milestone(s) pending in your roadmap. Focus on completing them this week!")

    return recs[:5]  # Return top 5 recommendations
