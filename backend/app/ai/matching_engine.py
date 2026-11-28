"""
AI Smart Skill Matching Engine for SkillSwap AI.

Scoring formula (total = 100%):
  skill_compatibility    = 35%
  proficiency_suitability = 20%
  goal_similarity        = 15%
  availability_compat    = 15%
  review_score           = 10%
  language_compat        =  5%
"""

from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.models import (User, UserTeachingSkill, UserLearningSkill,
                                UserAvailability, UserLanguage, Match, Review, Skill)
import logging

logger = logging.getLogger(__name__)

_model = None


def get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer('all-MiniLM-L6-v2')
    return _model


def _get_user_skills(db: Session, user_id: int):
    teaching = db.query(UserTeachingSkill).filter(UserTeachingSkill.user_id == user_id).all()
    learning = db.query(UserLearningSkill).filter(UserLearningSkill.user_id == user_id).all()
    return teaching, learning


def _build_skill_text(skills, db: Session) -> str:
    texts = []
    for s in skills:
        skill = db.query(Skill).filter(Skill.id == s.skill_id).first()
        if skill:
            desc = s.description if hasattr(s, 'description') and s.description else ""
            texts.append(f"{skill.name} {skill.description or ''} {desc}".strip())
    return " | ".join(texts) if texts else ""


def _skill_compatibility_score(
    user_teaching: List[UserTeachingSkill],
    user_learning: List[UserLearningSkill],
    other_teaching: List[UserTeachingSkill],
    other_learning: List[UserLearningSkill],
    db: Session,
    model: SentenceTransformer,
) -> tuple:
    """
    Returns (normalized_score 0-1, is_mutual_match, matched_teach_skills, matched_learn_skills).
    """
    user_teach_text = _build_skill_text(user_teaching, db)
    user_learn_text = _build_skill_text(user_learning, db)
    other_teach_text = _build_skill_text(other_teaching, db)
    other_learn_text = _build_skill_text(other_learning, db)

    if not user_teach_text or not user_learn_text or not other_teach_text or not other_learn_text:
        return 0.0, False, [], []

    vec_user_teach = model.encode([user_teach_text])[0]
    vec_other_learn = model.encode([other_learn_text])[0]
    sim_user_to_other = float(cosine_similarity([vec_user_teach], [vec_other_learn])[0][0])

    vec_other_teach = model.encode([other_teach_text])[0]
    vec_user_learn = model.encode([user_learn_text])[0]
    sim_other_to_user = float(cosine_similarity([vec_other_teach], [vec_user_learn])[0][0])

    THRESHOLD = 0.25
    is_mutual = sim_user_to_other > THRESHOLD and sim_other_to_user > THRESHOLD

    combined = (sim_user_to_other + sim_other_to_user) / 2.0
    score = max(0.0, min(1.0, combined))

    user_teach_names = []
    for uts in user_teaching:
        sk = db.query(Skill).filter(Skill.id == uts.skill_id).first()
        if sk:
            user_teach_names.append(sk.name)

    other_teach_names = []
    for ots in other_teaching:
        sk = db.query(Skill).filter(Skill.id == ots.skill_id).first()
        if sk:
            other_teach_names.append(sk.name)

    return score, is_mutual, user_teach_names, other_teach_names


def _proficiency_score(
    user_teaching: List[UserTeachingSkill],
    other_learning: List[UserLearningSkill],
) -> float:
    """Score based on whether teacher's proficiency fits learner's goal level."""
    level_map = {"beginner": 1, "intermediate": 2, "advanced": 3}
    scores = []
    for teach in user_teaching:
        for learn in other_learning:
            if teach.skill_id == learn.skill_id:
                teach_level = level_map.get(teach.proficiency_level, 2)
                goal_level = level_map.get(learn.goal_level or "intermediate", 2)
                if teach_level >= goal_level:
                    scores.append(1.0)
                else:
                    gap = goal_level - teach_level
                    scores.append(max(0.0, 1.0 - gap * 0.4))
    return float(np.mean(scores)) if scores else 0.5


def _goal_similarity_score(
    user_learning: List[UserLearningSkill],
    other_learning: List[UserLearningSkill],
    model: SentenceTransformer,
    db: Session,
) -> float:
    """Users with similar learning goals make better exchange partners."""
    user_text = _build_skill_text(user_learning, db)
    other_text = _build_skill_text(other_learning, db)
    if not user_text or not other_text:
        return 0.5
    vec1 = model.encode([user_text])[0]
    vec2 = model.encode([other_text])[0]
    sim = float(cosine_similarity([vec1], [vec2])[0][0])
    return max(0.0, min(1.0, sim))


def _availability_score(
    user_avail: List[UserAvailability],
    other_avail: List[UserAvailability],
) -> float:
    """Fraction of overlapping availability windows."""
    if not user_avail or not other_avail:
        return 0.5
    user_slots = {(a.day_of_week, str(a.start_time), str(a.end_time)) for a in user_avail}
    other_slots = {(a.day_of_week, str(a.start_time), str(a.end_time)) for a in other_avail}
    if not user_slots or not other_slots:
        return 0.5
    overlap = len(user_slots & other_slots)
    total = len(user_slots | other_slots)
    return overlap / total if total > 0 else 0.5


def _review_score(user_id: int, db: Session) -> float:
    """Average rating normalized to 0-1."""
    reviews = db.query(Review).filter(Review.reviewee_id == user_id).all()
    if not reviews:
        return 0.7
    avg = np.mean([r.rating for r in reviews])
    return (avg - 1) / 4.0


def _language_score(
    user_langs: List[UserLanguage],
    other_langs: List[UserLanguage],
) -> float:
    """Fraction of shared languages."""
    if not user_langs or not other_langs:
        return 0.5
    user_set = {l.language.lower() for l in user_langs}
    other_set = {l.language.lower() for l in other_langs}
    shared = user_set & other_set
    return len(shared) / max(len(user_set), len(other_set)) if (user_set or other_set) else 0.5


def compute_match(user_id: int, other_id: int, db: Session) -> Optional[Dict[str, Any]]:
    """
    Compute a full compatibility match between user_id and other_id.
    Returns None if not a valid mutual match.
    """
    model = get_model()

    user_teaching, user_learning = _get_user_skills(db, user_id)
    other_teaching, other_learning = _get_user_skills(db, other_id)

    if not user_teaching or not user_learning or not other_teaching or not other_learning:
        return None

    skill_score, is_mutual, user_teach_names, other_teach_names = _skill_compatibility_score(
        user_teaching, user_learning, other_teaching, other_learning, db, model
    )

    if not is_mutual:
        return None

    proficiency = _proficiency_score(user_teaching, other_learning)
    goal_sim = _goal_similarity_score(user_learning, other_learning, model, db)

    user_avail = db.query(UserAvailability).filter(UserAvailability.user_id == user_id).all()
    other_avail = db.query(UserAvailability).filter(UserAvailability.user_id == other_id).all()
    avail_score = _availability_score(user_avail, other_avail)

    rev_score = _review_score(other_id, db)

    user_langs = db.query(UserLanguage).filter(UserLanguage.user_id == user_id).all()
    other_langs = db.query(UserLanguage).filter(UserLanguage.user_id == other_id).all()
    lang_score = _language_score(user_langs, other_langs)

    total = (
        skill_score * 0.35
        + proficiency * 0.20
        + goal_sim * 0.15
        + avail_score * 0.15
        + rev_score * 0.10
        + lang_score * 0.05
    )
    total_pct = round(total * 100, 1)

    explanation = (
        f"You can teach {', '.join(user_teach_names) or 'your skills'} which this user wants to learn, "
        f"and they can teach {', '.join(other_teach_names) or 'their skills'} which you want to learn. "
        f"Skill compatibility: {round(skill_score*100)}%, "
        f"Proficiency fit: {round(proficiency*100)}%, "
        f"Goal alignment: {round(goal_sim*100)}%, "
        f"Schedule overlap: {round(avail_score*100)}%."
    )

    return {
        "compatibility_score": total_pct,
        "skill_compatibility": round(skill_score * 100, 1),
        "proficiency_score": round(proficiency * 100, 1),
        "goal_similarity": round(goal_sim * 100, 1),
        "availability_score": round(avail_score * 100, 1),
        "review_score": round(rev_score * 100, 1),
        "language_score": round(lang_score * 100, 1),
        "explanation": explanation,
        "matched_teaching_skills": user_teach_names,
        "matched_learning_skills": other_teach_names,
        "is_mutual": True,
    }


def run_matching_for_user(user_id: int, db: Session) -> List[Dict[str, Any]]:
    """
    Run the full matching pipeline for a user against all other active users.
    Saves results to the matches table and returns ranked matches.
    """
    all_users = db.query(User).filter(
        User.id != user_id,
        User.is_active == True
    ).all()

    results = []
    for other in all_users:
        try:
            match_data = compute_match(user_id, other.id, db)
            if match_data is None:
                continue

            from sqlalchemy import or_, and_
            existing = db.query(Match).filter(
                or_(
                    and_(Match.user1_id == user_id, Match.user2_id == other.id),
                    and_(Match.user1_id == other.id, Match.user2_id == user_id)
                )
            ).first()

            if existing:
                for k, v in match_data.items():
                    if hasattr(existing, k) and k != "is_mutual":
                        setattr(existing, k, v)
                db.commit()
                db.refresh(existing)
                match_id = existing.id
            else:
                new_match = Match(
                    user1_id=user_id,
                    user2_id=other.id,
                    **{k: v for k, v in match_data.items() if k != "is_mutual"}
                )
                db.add(new_match)
                db.commit()
                db.refresh(new_match)
                match_id = new_match.id

            results.append({
                "match_id": match_id,
                "other_user": other,
                **match_data,
            })
        except Exception as e:
            logger.error(f"Error computing match {user_id}<->{other.id}: {e}")
            db.rollback()
            continue

    results.sort(key=lambda x: x["compatibility_score"], reverse=True)
    return results
