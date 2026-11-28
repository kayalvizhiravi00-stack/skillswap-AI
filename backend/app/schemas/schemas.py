from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum


# ─────────────────────────── Enums ───────────────────────────

class ProficiencyLevelEnum(str, Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class ExchangeStatusEnum(str, Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    cancelled = "cancelled"


class SessionStatusEnum(str, Enum):
    proposed = "proposed"
    accepted = "accepted"
    completed = "completed"
    cancelled = "cancelled"


# ─────────────────────────── Auth ───────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None


# ─────────────────────────── User ───────────────────────────

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    bio: Optional[str] = None
    location: Optional[str] = None
    profile_image: Optional[str] = None
    is_active: bool
    is_admin: bool
    time_credits: int
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    location: Optional[str] = None


class UserPublicResponse(BaseModel):
    id: int
    full_name: str
    bio: Optional[str] = None
    location: Optional[str] = None
    profile_image: Optional[str] = None
    time_credits: int

    model_config = {"from_attributes": True}


# ─────────────────────────── Skill / Category ───────────────────────────

class CategoryResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None

    model_config = {"from_attributes": True}


class SkillCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category_id: Optional[int] = None


class SkillResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    category_name: Optional[str] = None

    model_config = {"from_attributes": True}


class TeachingSkillCreate(BaseModel):
    skill_id: int
    proficiency_level: ProficiencyLevelEnum = ProficiencyLevelEnum.intermediate
    description: Optional[str] = None
    years_experience: Optional[float] = 0.0


class TeachingSkillResponse(BaseModel):
    id: int
    skill_id: int
    skill_name: Optional[str] = None
    proficiency_level: str
    description: Optional[str] = None
    years_experience: Optional[float] = None

    model_config = {"from_attributes": True}


class LearningSkillCreate(BaseModel):
    skill_id: int
    current_level: Optional[str] = "beginner"
    goal_level: Optional[str] = "intermediate"
    priority: Optional[int] = 1


class LearningSkillResponse(BaseModel):
    id: int
    skill_id: int
    skill_name: Optional[str] = None
    current_level: Optional[str] = None
    goal_level: Optional[str] = None
    priority: Optional[int] = None

    model_config = {"from_attributes": True}


class AvailabilityCreate(BaseModel):
    day_of_week: int  # 0-6
    start_time: str   # "HH:MM"
    end_time: str     # "HH:MM"
    timezone: Optional[str] = "UTC"


class AvailabilityResponse(BaseModel):
    id: int
    day_of_week: int
    start_time: Any
    end_time: Any
    timezone: Optional[str] = None

    model_config = {"from_attributes": True}


class LanguageCreate(BaseModel):
    language: str
    proficiency: Optional[str] = "conversational"


class LanguageResponse(BaseModel):
    id: int
    language: str
    proficiency: Optional[str] = None

    model_config = {"from_attributes": True}


# ─────────────────────────── Matching ───────────────────────────

class MatchResponse(BaseModel):
    id: int
    matched_user: UserPublicResponse
    compatibility_score: float
    skill_compatibility: Optional[float] = None
    proficiency_score: Optional[float] = None
    goal_similarity: Optional[float] = None
    availability_score: Optional[float] = None
    review_score: Optional[float] = None
    language_score: Optional[float] = None
    explanation: Optional[str] = None
    matched_teaching_skills: Optional[List[str]] = None
    matched_learning_skills: Optional[List[str]] = None

    model_config = {"from_attributes": True}


# ─────────────────────────── Exchange ───────────────────────────

class ExchangeRequestCreate(BaseModel):
    receiver_id: int
    sender_skill_id: Optional[int] = None
    receiver_skill_id: Optional[int] = None
    message: Optional[str] = None


class ExchangeRequestResponse(BaseModel):
    id: int
    sender: UserPublicResponse
    receiver: UserPublicResponse
    status: str
    message: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────── Messaging ───────────────────────────

class MessageCreate(BaseModel):
    content: str


class MessageResponse(BaseModel):
    id: int
    sender_id: int
    content: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationResponse(BaseModel):
    id: int
    other_user: UserPublicResponse
    last_message: Optional[str] = None
    unread_count: int = 0
    last_message_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ─────────────────────────── Sessions ───────────────────────────

class SessionCreate(BaseModel):
    learner_id: Optional[int] = None
    teacher_id: Optional[int] = None
    skill_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: Optional[int] = 60
    meeting_link: Optional[str] = None


class SessionResponse(BaseModel):
    id: int
    teacher_id: int
    learner_id: int
    skill_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int
    meeting_link: Optional[str] = None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────── Assessment ───────────────────────────

class AssessmentCreate(BaseModel):
    skill_id: int
    level: str = "beginner"


class QuestionResponse(BaseModel):
    id: int
    question_text: str
    options: List[str]
    topic: Optional[str] = None

    model_config = {"from_attributes": True}


class AssessmentStartResponse(BaseModel):
    assessment_id: int
    skill_id: int
    level: str
    questions: List[QuestionResponse]


class AnswerSubmit(BaseModel):
    question_id: int
    selected_index: int


class AssessmentSubmit(BaseModel):
    answers: List[AnswerSubmit]


class AssessmentResponse(BaseModel):
    id: int
    skill_id: int
    level: str
    total_questions: int
    correct_answers: int
    score_percent: float
    estimated_level: Optional[str] = None
    recommendations: Optional[List[str]] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────── Roadmap ───────────────────────────

class RoadmapCreate(BaseModel):
    skill_id: Optional[int] = None
    skill_name: Optional[str] = None
    current_level: Optional[str] = "beginner"
    target_level: Optional[str] = "intermediate"
    duration_weeks: Optional[int] = 4
    learning_goal: Optional[str] = None


class MilestoneResponse(BaseModel):
    id: int
    week_number: int
    title: str
    description: Optional[str] = None
    topics: Optional[List[str]] = None
    activities: Optional[List[str]] = None
    is_completed: bool
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class RoadmapResponse(BaseModel):
    id: int
    skill_id: int
    title: str
    current_level: Optional[str] = None
    target_level: Optional[str] = None
    duration_weeks: int
    learning_goal: Optional[str] = None
    is_active: bool
    created_at: datetime
    milestones: List[MilestoneResponse] = []

    model_config = {"from_attributes": True}


# ─────────────────────────── Community ───────────────────────────

class PostCreate(BaseModel):
    title: str
    content: str
    category: Optional[str] = None
    tags: Optional[List[str]] = []


class PostResponse(BaseModel):
    id: int
    author: UserPublicResponse
    title: str
    content: str
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    likes_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class CommentCreate(BaseModel):
    content: str


class CommentResponse(BaseModel):
    id: int
    author: UserPublicResponse
    content: str
    likes_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class PostDetailResponse(BaseModel):
    id: int
    author: UserPublicResponse
    title: str
    content: str
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    likes_count: int
    created_at: datetime
    comments: List[CommentResponse] = []

    model_config = {"from_attributes": True}


# ─────────────────────────── Notifications ───────────────────────────

class NotificationResponse(BaseModel):
    id: int
    type: str
    title: str
    message: Optional[str] = None
    is_read: bool
    related_id: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────── Admin ───────────────────────────

class AdminStatsResponse(BaseModel):
    total_users: int
    active_users: int
    total_sessions: int
    completed_sessions: int
    total_matches: int
    total_posts: int
    total_reports: int
    pending_reports: int


class TimeCreditAdjust(BaseModel):
    user_id: int
    amount: int
    transaction_type: str  # credit/debit
    description: Optional[str] = None


# ─────────────────────────── AI ───────────────────────────

class ChatMessage(BaseModel):
    role: str  # user / assistant
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []


class ChatResponse(BaseModel):
    reply: str


class SkillRecommendation(BaseModel):
    skill_id: int
    skill_name: str
    reason: str
    potential_partners_count: int


class ProgressAnalysisResponse(BaseModel):
    total_teaching_hours: float
    total_learning_hours: float
    completed_sessions: int
    upcoming_sessions: int
    streak_days: int
    recommendations: List[str]
    weekly_activity: List[dict]
    monthly_progress: List[dict]


# ─────────────────────────── Report ───────────────────────────

class ReportCreate(BaseModel):
    reason: str
    description: Optional[str] = None


class ReportResponse(BaseModel):
    id: int
    reason: str
    description: Optional[str] = None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
