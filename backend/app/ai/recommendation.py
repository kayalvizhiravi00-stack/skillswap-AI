"""
Skill Recommendation Engine for SkillSwap AI.
Recommends skills to users based on their current profile, category affinity, and partner availability.
"""

from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models.models import (
    User, Skill, SkillCategory, UserTeachingSkill, UserLearningSkill
)
import logging

logger = logging.getLogger(__name__)


def recommend_skills_for_user(user_id: int, db: Session) -> List[Dict[str, Any]]:
    """
    Recommend skills for a user to learn or teach based on:
    1. Category affinity (what categories they already engage with)
    2. Skills their matches teach (what matched partners can offer)
    3. Complementary skills (popular skills in same categories they're missing)
    4. Potential partners who teach those skills

    Returns:
        List of dicts: [{"skill": Skill, "reason": str, "related_skills": [...], "potential_partners_count": int}]
    """
    # Get user's current skill IDs
    teaching_skill_ids = {
        s.skill_id for s in db.query(UserTeachingSkill).filter(UserTeachingSkill.user_id == user_id).all()
    }
    learning_skill_ids = {
        s.skill_id for s in db.query(UserLearningSkill).filter(UserLearningSkill.user_id == user_id).all()
    }
    all_user_skill_ids = teaching_skill_ids | learning_skill_ids

    # Get category affinities from current skills
    all_skills_in_profile = db.query(Skill).filter(Skill.id.in_(all_user_skill_ids)).all()
    category_counts: Dict[int, int] = {}
    for sk in all_skills_in_profile:
        if sk.category_id:
            category_counts[sk.category_id] = category_counts.get(sk.category_id, 0) + 1

    recommendations: List[Dict[str, Any]] = []
    seen_skill_ids = set(all_user_skill_ids)

    # 1. Recommend skills from same categories (category affinity)
    if category_counts:
        top_category_id = max(category_counts, key=lambda k: category_counts[k])
        category_skills = db.query(Skill).filter(
            Skill.category_id == top_category_id,
            ~Skill.id.in_(seen_skill_ids)
        ).limit(5).all()

        for skill in category_skills:
            if skill.id in seen_skill_ids:
                continue
            category = db.query(SkillCategory).filter(SkillCategory.id == skill.category_id).first()
            partners_count = db.query(UserTeachingSkill).filter(
                UserTeachingSkill.skill_id == skill.id,
                UserTeachingSkill.user_id != user_id
            ).count()
            recommendations.append({
                "skill": skill,
                "reason": f"Complements your skills in {category.name if category else 'this category'}",
                "related_skills": [s.name for s in all_skills_in_profile if s.category_id == top_category_id][:3],
                "potential_partners_count": partners_count,
            })
            seen_skill_ids.add(skill.id)

    # 2. Recommend popular skills that many others teach (high partner availability)
    popular_taught_skills = (
        db.query(UserTeachingSkill.skill_id, db.func.count(UserTeachingSkill.id).label("cnt"))
        .filter(UserTeachingSkill.user_id != user_id)
        .group_by(UserTeachingSkill.skill_id)
        .order_by(db.func.count(UserTeachingSkill.id).desc())
        .limit(20)
        .all()
    )

    for row in popular_taught_skills:
        if len(recommendations) >= 10:
            break
        skill_id, cnt = row.skill_id, row.cnt
        if skill_id in seen_skill_ids:
            continue
        skill = db.query(Skill).filter(Skill.id == skill_id).first()
        if not skill:
            continue
        recommendations.append({
            "skill": skill,
            "reason": f"Popular skill — {cnt} users on SkillSwap can teach this",
            "related_skills": [],
            "potential_partners_count": cnt,
        })
        seen_skill_ids.add(skill_id)

    # 3. If user teaches skills, recommend complementary learning paths
    if teaching_skill_ids:
        teaching_skills = db.query(Skill).filter(Skill.id.in_(teaching_skill_ids)).all()
        for teach_skill in teaching_skills[:3]:
            if teach_skill.category_id:
                sibling_skills = db.query(Skill).filter(
                    Skill.category_id == teach_skill.category_id,
                    ~Skill.id.in_(seen_skill_ids)
                ).limit(3).all()
                for sibling in sibling_skills:
                    if len(recommendations) >= 12:
                        break
                    partners_count = db.query(UserTeachingSkill).filter(
                        UserTeachingSkill.skill_id == sibling.id,
                        UserTeachingSkill.user_id != user_id
                    ).count()
                    recommendations.append({
                        "skill": sibling,
                        "reason": f"Pairs well with your {teach_skill.name} skill",
                        "related_skills": [teach_skill.name],
                        "potential_partners_count": partners_count,
                    })
                    seen_skill_ids.add(sibling.id)

    # Sort by potential partners count descending
    recommendations.sort(key=lambda x: x["potential_partners_count"], reverse=True)

    return recommendations[:10]
