from sqlalchemy import (
    Column, Integer, String, Boolean, Float, Text, DateTime, ForeignKey,
    UniqueConstraint, Index, Enum as SAEnum, JSON, Time
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database.base import Base


# ─────────────────────────── Enums ───────────────────────────

class ProficiencyLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class ExchangeStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    cancelled = "cancelled"


class SessionStatus(str, enum.Enum):
    proposed = "proposed"
    accepted = "accepted"
    completed = "completed"
    cancelled = "cancelled"


class TransactionType(str, enum.Enum):
    credit = "credit"
    debit = "debit"


class ReportStatus(str, enum.Enum):
    pending = "pending"
    reviewed = "reviewed"
    resolved = "resolved"


# ─────────────────────────── Models ───────────────────────────

class SkillCategory(Base):
    __tablename__ = "skill_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text)
    icon = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    skills = relationship("Skill", back_populates="category")


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    description = Column(Text)
    category_id = Column(Integer, ForeignKey("skill_categories.id"), nullable=True)
    is_predefined = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    category = relationship("SkillCategory", back_populates="skills")
    teaching_skills = relationship("UserTeachingSkill", back_populates="skill")
    learning_skills = relationship("UserLearningSkill", back_populates="skill")
    assessment_questions = relationship("AssessmentQuestion", back_populates="skill")
    assessments = relationship("Assessment", back_populates="skill")
    roadmaps = relationship("Roadmap", back_populates="skill")
    learning_progress = relationship("LearningProgress", back_populates="skill")
    sessions = relationship("LearningSession", back_populates="skill")

    __table_args__ = (
        Index("ix_skills_name", "name"),
        Index("ix_skills_category_id", "category_id"),
    )


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(200), nullable=False)
    bio = Column(Text)
    location = Column(String(200))
    profile_image = Column(String(500))
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    time_credits = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    last_active = Column(DateTime(timezone=True), server_default=func.now())

    teaching_skills = relationship("UserTeachingSkill", back_populates="user", cascade="all, delete-orphan")
    learning_skills = relationship("UserLearningSkill", back_populates="user", cascade="all, delete-orphan")
    availability = relationship("UserAvailability", back_populates="user", cascade="all, delete-orphan")
    languages = relationship("UserLanguage", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    assessments = relationship("Assessment", back_populates="user")
    roadmaps = relationship("Roadmap", back_populates="user")
    learning_progress = relationship("LearningProgress", back_populates="user")
    reviews_given = relationship("Review", foreign_keys="Review.reviewer_id", back_populates="reviewer")
    reviews_received = relationship("Review", foreign_keys="Review.reviewee_id", back_populates="reviewee")
    community_posts = relationship("CommunityPost", back_populates="author")
    comments = relationship("Comment", back_populates="author")
    time_credit_transactions = relationship("TimeCreditTransaction", back_populates="user")
    reports_made = relationship("Report", foreign_keys="Report.reporter_id", back_populates="reporter")
    reports_received = relationship("Report", foreign_keys="Report.reported_user_id", back_populates="reported_user")


class UserTeachingSkill(Base):
    __tablename__ = "user_teaching_skills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    proficiency_level = Column(SAEnum(ProficiencyLevel), nullable=False, default=ProficiencyLevel.intermediate)
    description = Column(Text)
    years_experience = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="teaching_skills")
    skill = relationship("Skill", back_populates="teaching_skills")

    __table_args__ = (
        UniqueConstraint("user_id", "skill_id", name="uq_user_teaching_skill"),
        Index("ix_user_teaching_skills_user_id", "user_id"),
    )


class UserLearningSkill(Base):
    __tablename__ = "user_learning_skills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    current_level = Column(String(50), default="beginner")
    goal_level = Column(String(50), default="intermediate")
    priority = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="learning_skills")
    skill = relationship("Skill", back_populates="learning_skills")

    __table_args__ = (
        UniqueConstraint("user_id", "skill_id", name="uq_user_learning_skill"),
        Index("ix_user_learning_skills_user_id", "user_id"),
    )


class UserAvailability(Base):
    __tablename__ = "user_availability"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    day_of_week = Column(Integer, nullable=False)  # 0=Monday..6=Sunday
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    timezone = Column(String(100), default="UTC")

    user = relationship("User", back_populates="availability")

    __table_args__ = (Index("ix_user_availability_user_id", "user_id"),)


class UserLanguage(Base):
    __tablename__ = "user_languages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    language = Column(String(100), nullable=False)
    proficiency = Column(String(50), default="conversational")

    user = relationship("User", back_populates="languages")

    __table_args__ = (Index("ix_user_languages_user_id", "user_id"),)


class Match(Base):
    __tablename__ = "matches"

    id = Column(Integer, primary_key=True, index=True)
    user1_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    user2_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    compatibility_score = Column(Float, default=0.0)
    skill_compatibility = Column(Float, default=0.0)
    proficiency_score = Column(Float, default=0.0)
    goal_similarity = Column(Float, default=0.0)
    availability_score = Column(Float, default=0.0)
    review_score = Column(Float, default=0.0)
    language_score = Column(Float, default=0.0)
    explanation = Column(Text)
    matched_teaching_skills = Column(JSON, default=list)
    matched_learning_skills = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user1 = relationship("User", foreign_keys=[user1_id])
    user2 = relationship("User", foreign_keys=[user2_id])

    __table_args__ = (
        UniqueConstraint("user1_id", "user2_id", name="uq_match_pair"),
        Index("ix_matches_user1_id", "user1_id"),
        Index("ix_matches_user2_id", "user2_id"),
    )


class ExchangeRequest(Base):
    __tablename__ = "exchange_requests"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    sender_skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    receiver_skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    message = Column(Text)
    status = Column(SAEnum(ExchangeStatus), default=ExchangeStatus.pending)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    sender = relationship("User", foreign_keys=[sender_id])
    receiver = relationship("User", foreign_keys=[receiver_id])
    sender_skill = relationship("Skill", foreign_keys=[sender_skill_id])
    receiver_skill = relationship("Skill", foreign_keys=[receiver_skill_id])

    __table_args__ = (
        Index("ix_exchange_requests_sender_id", "sender_id"),
        Index("ix_exchange_requests_receiver_id", "receiver_id"),
    )


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    participant1_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    participant2_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    last_message_at = Column(DateTime(timezone=True), server_default=func.now())

    participant1 = relationship("User", foreign_keys=[participant1_id])
    participant2 = relationship("User", foreign_keys=[participant2_id])
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("participant1_id", "participant2_id", name="uq_conversation_pair"),
        Index("ix_conversations_participant1_id", "participant1_id"),
        Index("ix_conversations_participant2_id", "participant2_id"),
    )


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id])

    __table_args__ = (Index("ix_messages_conversation_id", "conversation_id"),)


class LearningSession(Base):
    __tablename__ = "learning_sessions"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    learner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    title = Column(String(300), nullable=False)
    description = Column(Text)
    scheduled_at = Column(DateTime(timezone=True), nullable=False)
    duration_minutes = Column(Integer, default=60)
    meeting_link = Column(String(500))
    status = Column(SAEnum(SessionStatus), default=SessionStatus.proposed)
    credit_awarded = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    teacher = relationship("User", foreign_keys=[teacher_id])
    learner = relationship("User", foreign_keys=[learner_id])
    skill = relationship("Skill", back_populates="sessions")
    reviews = relationship("Review", back_populates="session")

    __table_args__ = (
        Index("ix_learning_sessions_teacher_id", "teacher_id"),
        Index("ix_learning_sessions_learner_id", "learner_id"),
    )


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    level = Column(String(50), nullable=False)
    total_questions = Column(Integer, default=0)
    correct_answers = Column(Integer, default=0)
    score_percent = Column(Float, default=0.0)
    estimated_level = Column(String(50))
    recommendations = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="assessments")
    skill = relationship("Skill", back_populates="assessments")
    results = relationship("AssessmentResult", back_populates="assessment", cascade="all, delete-orphan")

    __table_args__ = (Index("ix_assessments_user_id", "user_id"),)


class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id = Column(Integer, primary_key=True, index=True)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    level = Column(String(50), nullable=False)
    question_text = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)  # list of 4 strings
    correct_index = Column(Integer, nullable=False)  # 0-3
    topic = Column(String(200))
    explanation = Column(Text)

    skill = relationship("Skill", back_populates="assessment_questions")

    __table_args__ = (Index("ix_assessment_questions_skill_level", "skill_id", "level"),)


class AssessmentResult(Base):
    __tablename__ = "assessment_results"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(Integer, ForeignKey("assessment_questions.id"), nullable=False)
    selected_index = Column(Integer)
    is_correct = Column(Boolean, default=False)

    assessment = relationship("Assessment", back_populates="results")
    question = relationship("AssessmentQuestion")


class Roadmap(Base):
    __tablename__ = "roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    skill_name = Column(String(200), nullable=False, default="")
    title = Column(String(300), nullable=False)
    current_level = Column(String(50))
    target_level = Column(String(50))
    duration_weeks = Column(Integer, default=4)
    learning_goal = Column(Text)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="roadmaps")
    skill = relationship("Skill", back_populates="roadmaps")
    milestones = relationship("RoadmapMilestone", back_populates="roadmap", cascade="all, delete-orphan", order_by="RoadmapMilestone.week_number")

    __table_args__ = (Index("ix_roadmaps_user_id", "user_id"),)


class PostLike(Base):
    __tablename__ = "post_likes"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    post_id = Column(Integer, ForeignKey("community_posts.id", ondelete="CASCADE"), primary_key=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class RoadmapMilestone(Base):
    __tablename__ = "roadmap_milestones"

    id = Column(Integer, primary_key=True, index=True)
    roadmap_id = Column(Integer, ForeignKey("roadmaps.id", ondelete="CASCADE"), nullable=False)
    week_number = Column(Integer, nullable=False)
    title = Column(String(300), nullable=False)
    description = Column(Text)
    topics = Column(JSON, default=list)
    activities = Column(JSON, default=list)
    mini_project = Column(Text)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    roadmap = relationship("Roadmap", back_populates="milestones")


class LearningProgress(Base):
    __tablename__ = "learning_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    session_type = Column(String(50), default="learning")  # teaching/learning
    hours_spent = Column(Float, default=0.0)
    notes = Column(Text)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="learning_progress")
    skill = relationship("Skill", back_populates="learning_progress")

    __table_args__ = (Index("ix_learning_progress_user_id", "user_id"),)


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    reviewer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reviewee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    session_id = Column(Integer, ForeignKey("learning_sessions.id", ondelete="SET NULL"), nullable=True)
    rating = Column(Integer, nullable=False)  # 1-5
    comment = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    reviewer = relationship("User", foreign_keys=[reviewer_id], back_populates="reviews_given")
    reviewee = relationship("User", foreign_keys=[reviewee_id], back_populates="reviews_received")
    session = relationship("LearningSession", back_populates="reviews")

    __table_args__ = (Index("ix_reviews_reviewee_id", "reviewee_id"),)


class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(300), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(100))
    tags = Column(JSON, default=list)
    likes_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    author = relationship("User", back_populates="community_posts")
    comments = relationship("Comment", back_populates="post", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="post")

    __table_args__ = (Index("ix_community_posts_author_id", "author_id"),)


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("community_posts.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    likes_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    post = relationship("CommunityPost", back_populates="comments")
    author = relationship("User", back_populates="comments")

    __table_args__ = (Index("ix_comments_post_id", "post_id"),)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String(100), nullable=False)
    title = Column(String(300), nullable=False)
    message = Column(Text)
    is_read = Column(Boolean, default=False)
    related_id = Column(Integer)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="notifications")

    __table_args__ = (Index("ix_notifications_user_id", "user_id"),)


class TimeCreditTransaction(Base):
    __tablename__ = "time_credit_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    session_id = Column(Integer, ForeignKey("learning_sessions.id", ondelete="SET NULL"), nullable=True)
    amount = Column(Integer, nullable=False)
    transaction_type = Column(SAEnum(TransactionType), nullable=False)
    description = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="time_credit_transactions")

    __table_args__ = (Index("ix_time_credit_transactions_user_id", "user_id"),)


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reported_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    post_id = Column(Integer, ForeignKey("community_posts.id", ondelete="SET NULL"), nullable=True)
    reason = Column(String(200), nullable=False)
    description = Column(Text)
    status = Column(SAEnum(ReportStatus), default=ReportStatus.pending)
    admin_notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="reports_made")
    reported_user = relationship("User", foreign_keys=[reported_user_id], back_populates="reports_received")
    post = relationship("CommunityPost", back_populates="reports")

    __table_args__ = (Index("ix_reports_status", "status"),)
