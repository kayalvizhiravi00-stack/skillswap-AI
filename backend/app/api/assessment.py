from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database.base import get_db
from app.core.dependencies import get_current_user
from app.schemas.schemas import AssessmentCreate, AssessmentSubmit

router = APIRouter()


@router.post("/assessments/start")
def start_assessment(data: AssessmentCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Assessment, AssessmentQuestion, Skill
    from app.ai.skill_assessment import get_questions_for_skill, generate_questions_with_gemini
    from app.core.config import settings

    skill = db.query(Skill).filter(Skill.id == data.skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    questions = get_questions_for_skill(data.skill_id, data.level, db)
    if not questions and settings.GEMINI_API_KEY:
        generated = generate_questions_with_gemini(skill.name, data.level, settings.GEMINI_API_KEY)
        for q in generated:
            aq = AssessmentQuestion(
                skill_id=data.skill_id, level=data.level,
                question_text=q["question_text"], options=q["options"],
                correct_index=q["correct_index"], topic=q.get("topic", "General"),
                explanation=q.get("explanation", ""),
            )
            db.add(aq)
        db.commit()
        questions = get_questions_for_skill(data.skill_id, data.level, db)

    if not questions:
        raise HTTPException(status_code=404, detail="No assessment questions available for this skill and level")

    assessment = Assessment(
        user_id=current_user.id, skill_id=data.skill_id,
        level=data.level, total_questions=len(questions),
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)

    return {
        "assessment_id": assessment.id,
        "skill_name": skill.name,
        "level": data.level,
        "questions": [
            {"id": q.id, "question_text": q.question_text, "options": q.options,
             "topic": q.topic, "correct_index": q.correct_index}
            for q in questions
        ]
    }


@router.post("/assessments/{assessment_id}/submit")
def submit_assessment(assessment_id: int, data: AssessmentSubmit, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Assessment, AssessmentQuestion, AssessmentResult
    assessment = db.query(Assessment).filter(
        Assessment.id == assessment_id, Assessment.user_id == current_user.id
    ).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    correct = 0
    topic_scores: dict = {}
    results = []
    for answer in data.answers:
        q = db.query(AssessmentQuestion).filter(AssessmentQuestion.id == answer.question_id).first()
        if not q:
            continue
        is_correct = q.correct_index == answer.selected_index
        if is_correct:
            correct += 1
        topic = q.topic or "General"
        if topic not in topic_scores:
            topic_scores[topic] = {"correct": 0, "total": 0}
        topic_scores[topic]["correct"] += int(is_correct)
        topic_scores[topic]["total"] += 1
        result = AssessmentResult(
            assessment_id=assessment_id, question_id=q.id,
            selected_index=answer.selected_index, is_correct=is_correct,
        )
        db.add(result)
        results.append({"question_id": q.id, "is_correct": is_correct, "correct_index": q.correct_index,
                         "explanation": q.explanation})

    total = len(data.answers)
    score_pct = round((correct / total) * 100, 1) if total > 0 else 0

    # Estimate level
    if score_pct >= 80:
        estimated_level = "advanced"
        recommendations = ["Excellent! Consider taking an advanced project.", "Help others learn this skill."]
    elif score_pct >= 50:
        estimated_level = "intermediate"
        recommendations = ["Review the topics where you scored lower.", "Practice with real projects."]
    else:
        estimated_level = "beginner"
        recommendations = ["Revisit the fundamentals.", "Watch tutorials and read documentation.", "Find a mentor on SkillSwap AI."]

    assessment.correct_answers = correct
    assessment.score_percent = score_pct
    assessment.estimated_level = estimated_level
    assessment.recommendations = recommendations
    db.commit()

    return {
        "assessment_id": assessment_id,
        "total_questions": total,
        "correct_answers": correct,
        "incorrect_answers": total - correct,
        "score_percent": score_pct,
        "estimated_level": estimated_level,
        "topic_scores": {t: {"score": round(v["correct"]/v["total"]*100, 1), "correct": v["correct"], "total": v["total"]} for t, v in topic_scores.items()},
        "recommendations": recommendations,
        "detailed_results": results,
    }


@router.get("/assessments")
def list_assessments(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Assessment, Skill
    items = db.query(Assessment).filter(Assessment.user_id == current_user.id).order_by(Assessment.created_at.desc()).all()
    result = []
    for a in items:
        skill = db.query(Skill).filter(Skill.id == a.skill_id).first()
        result.append({
            "id": a.id, "skill_name": skill.name if skill else "", "level": a.level,
            "score_percent": float(a.score_percent), "estimated_level": a.estimated_level,
            "correct_answers": a.correct_answers, "total_questions": a.total_questions,
            "created_at": a.created_at,
        })
    return result


@router.get("/assessments/{assessment_id}")
def get_assessment(assessment_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    from app.models.models import Assessment, AssessmentResult, AssessmentQuestion, Skill
    a = db.query(Assessment).filter(Assessment.id == assessment_id, Assessment.user_id == current_user.id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found")
    skill = db.query(Skill).filter(Skill.id == a.skill_id).first()
    results = db.query(AssessmentResult).filter(AssessmentResult.assessment_id == assessment_id).all()
    return {
        "id": a.id, "skill_name": skill.name if skill else "", "level": a.level,
        "score_percent": float(a.score_percent), "estimated_level": a.estimated_level,
        "correct_answers": a.correct_answers, "total_questions": a.total_questions,
        "recommendations": a.recommendations, "created_at": a.created_at,
        "results": [{"question_id": r.question_id, "selected_index": r.selected_index, "is_correct": r.is_correct} for r in results],
    }
