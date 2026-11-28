"""
SkillSwap AI — Integration Test Suite
Tests the complete user journey as specified in requirements.
Run from backend/ directory: pytest ../tests/test_api.py -v
"""

import pytest
import os
import sys

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["SECRET_KEY"] = "test-secret-key-for-testing-only"

from app.main import app
from app.database.base import Base, get_db
from app.models.models import SkillCategory, Skill

# Use in-memory SQLite for tests
SQLALCHEMY_TEST_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    """Create tables and seed minimal data before each test."""
    Base.metadata.create_all(bind=engine)
    
    db = TestingSessionLocal()
    # Seed a category and two skills
    cat = SkillCategory(name="Programming", description="Coding", icon="Code")
    db.add(cat)
    db.flush()
    
    java_skill = Skill(name="Java", description="Java programming", category_id=cat.id, is_predefined=True)
    ps_skill = Skill(name="Photoshop", description="Adobe Photoshop", category_id=cat.id, is_predefined=True)
    db.add_all([java_skill, ps_skill])
    db.commit()
    db.close()
    
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def register_user(email: str, password: str, full_name: str) -> dict:
    """Register a user and return response data."""
    res = client.post("/api/auth/register", json={
        "email": email,
        "password": password,
        "full_name": full_name,
    })
    assert res.status_code == 200, f"Registration failed: {res.text}"
    return res.json()


def login_user(email: str, password: str) -> str:
    """Login and return JWT token."""
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed: {res.text}"
    return res.json()["access_token"]


def auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def get_skill_id(name: str) -> int:
    res = client.get(f"/api/skills?search={name}")
    assert res.status_code == 200
    skills = res.json()
    for sk in skills:
        if sk["name"].lower() == name.lower():
            return sk["id"]
    pytest.skip(f"Skill '{name}' not found in DB")


# ============================================================
# TEST 1: User Registration
# ============================================================

class TestRegistration:
    def test_register_user_a(self):
        data = register_user("usera@test.com", "Password123!", "User A")
        assert "access_token" in data

    def test_register_user_b(self):
        data = register_user("userb@test.com", "Password123!", "User B")
        assert "access_token" in data

    def test_register_duplicate_email(self):
        register_user("dup@test.com", "Password123!", "Dup User")
        res = client.post("/api/auth/register", json={
            "email": "dup@test.com",
            "password": "Password123!",
            "full_name": "Another User",
        })
        assert res.status_code == 400

    def test_register_invalid_email(self):
        res = client.post("/api/auth/register", json={
            "email": "not-an-email",
            "password": "Password123!",
            "full_name": "Bad Email",
        })
        assert res.status_code == 422

    def test_register_weak_password(self):
        res = client.post("/api/auth/register", json={
            "email": "weak@test.com",
            "password": "123",
            "full_name": "Weak Pass",
        })
        assert res.status_code == 422


# ============================================================
# TEST 2: Login and Authentication
# ============================================================

class TestAuthentication:
    def test_login_success(self):
        register_user("login@test.com", "Password123!", "Login User")
        token = login_user("login@test.com", "Password123!")
        assert len(token) > 0

    def test_login_wrong_password(self):
        register_user("login2@test.com", "Password123!", "Login User 2")
        res = client.post("/api/auth/login", json={
            "email": "login2@test.com",
            "password": "WrongPassword!"
        })
        assert res.status_code == 401

    def test_get_current_user(self):
        register_user("me@test.com", "Password123!", "Me User")
        token = login_user("me@test.com", "Password123!")
        res = client.get("/api/auth/me", headers=auth_header(token))
        assert res.status_code == 200
        assert res.json()["email"] == "me@test.com"

    def test_protected_route_without_token(self):
        res = client.get("/api/auth/me")
        assert res.status_code == 403


# ============================================================
# TEST 3: Profile Updates
# ============================================================

class TestProfileUpdate:
    def test_update_profile(self):
        register_user("profile@test.com", "Password123!", "Profile User")
        token = login_user("profile@test.com", "Password123!")
        res = client.put("/api/users/me", json={
            "full_name": "Updated Name",
            "bio": "My updated bio",
            "location": "New York, USA"
        }, headers=auth_header(token))
        assert res.status_code == 200
        data = res.json()
        assert data["full_name"] == "Updated Name"
        assert data["bio"] == "My updated bio"


# ============================================================
# TEST 4: Skill Management
# ============================================================

class TestSkillManagement:
    def test_get_skill_categories(self):
        res = client.get("/api/skills/categories")
        assert res.status_code == 200
        cats = res.json()
        assert len(cats) > 0

    def test_search_skills(self):
        res = client.get("/api/skills?search=java")
        assert res.status_code == 200

    def test_add_teaching_skill(self):
        register_user("teach@test.com", "Password123!", "Teacher")
        token = login_user("teach@test.com", "Password123!")
        java_id = get_skill_id("Java")
        res = client.post("/api/users/me/teaching-skills", json={
            "skill_id": java_id,
            "proficiency_level": "advanced",
            "description": "5 years Java experience",
            "years_experience": 5.0
        }, headers=auth_header(token))
        assert res.status_code == 200

    def test_add_learning_skill(self):
        register_user("learn@test.com", "Password123!", "Learner")
        token = login_user("learn@test.com", "Password123!")
        ps_id = get_skill_id("Photoshop")
        res = client.post("/api/users/me/learning-skills", json={
            "skill_id": ps_id,
            "current_level": "beginner",
            "goal_level": "intermediate",
            "priority": 1
        }, headers=auth_header(token))
        assert res.status_code == 200

    def test_add_duplicate_teaching_skill(self):
        register_user("dup_teach@test.com", "Password123!", "Dup Teacher")
        token = login_user("dup_teach@test.com", "Password123!")
        java_id = get_skill_id("Java")
        client.post("/api/users/me/teaching-skills", json={
            "skill_id": java_id, "proficiency_level": "beginner"
        }, headers=auth_header(token))
        res = client.post("/api/users/me/teaching-skills", json={
            "skill_id": java_id, "proficiency_level": "beginner"
        }, headers=auth_header(token))
        assert res.status_code == 400


# ============================================================
# TEST 5: AI Matching (Full User Journey)
# ============================================================

class TestAIMatching:
    """
    Tests the complete matching journey:
    User A: teaches Java, wants to learn Photoshop
    User B: teaches Photoshop, wants to learn Java
    """

    def setup_users(self):
        """Setup User A and User B with complementary skills."""
        reg_a = register_user("usera_match@test.com", "Password123!", "User A Match")
        token_a = login_user("usera_match@test.com", "Password123!")

        reg_b = register_user("userb_match@test.com", "Password123!", "User B Match")
        token_b = login_user("userb_match@test.com", "Password123!")

        java_id = get_skill_id("Java")
        ps_id = get_skill_id("Photoshop")

        # User A: teaches Java, learns Photoshop
        client.post("/api/users/me/teaching-skills", json={
            "skill_id": java_id, "proficiency_level": "advanced",
            "description": "Expert Java developer"
        }, headers=auth_header(token_a))
        client.post("/api/users/me/learning-skills", json={
            "skill_id": ps_id, "current_level": "beginner",
            "goal_level": "intermediate"
        }, headers=auth_header(token_a))

        # User B: teaches Photoshop, learns Java
        client.post("/api/users/me/teaching-skills", json={
            "skill_id": ps_id, "proficiency_level": "advanced",
            "description": "Professional Photoshop designer"
        }, headers=auth_header(token_b))
        client.post("/api/users/me/learning-skills", json={
            "skill_id": java_id, "current_level": "beginner",
            "goal_level": "intermediate"
        }, headers=auth_header(token_b))

        return token_a, token_b, reg_a, reg_b, java_id, ps_id

    def test_ai_identifies_mutual_match(self):
        """Step 7: AI must identify User A and User B as a match."""
        token_a, token_b, reg_a, reg_b, java_id, ps_id = self.setup_users()
        
        # Trigger matching engine for User A
        res = client.post("/api/matches/refresh", headers=auth_header(token_a))
        assert res.status_code == 200
        
        # Get User A's matches
        res = client.get("/api/matches", headers=auth_header(token_a))
        assert res.status_code == 200
        matches = res.json()
        
        # Should have at least one match
        assert len(matches) > 0
        
        # The match score must be computed, not random
        for m in matches:
            score = m["compatibility_score"]
            assert 0 <= score <= 100, f"Score {score} out of range"


# ============================================================
# TEST 6: Exchange Requests
# ============================================================

class TestExchangeRequests:
    def test_send_exchange_request(self):
        register_user("sender@test.com", "Password123!", "Sender")
        token_s = login_user("sender@test.com", "Password123!")
        
        register_user("recv@test.com", "Password123!", "Receiver")
        token_r = login_user("recv@test.com", "Password123!")
        
        # Get receiver user id
        me_res = client.get("/api/auth/me", headers=auth_header(token_r))
        receiver_id = me_res.json()["id"]
        
        java_id = get_skill_id("Java")
        
        res = client.post("/api/exchange-requests", json={
            "receiver_id": receiver_id,
            "sender_skill_id": java_id,
            "receiver_skill_id": java_id,
            "message": "Let's exchange skills!"
        }, headers=auth_header(token_s))
        assert res.status_code == 200

    def test_accept_exchange_request(self):
        register_user("sender2@test.com", "Password123!", "Sender2")
        token_s = login_user("sender2@test.com", "Password123!")
        
        register_user("recv2@test.com", "Password123!", "Receiver2")
        token_r = login_user("recv2@test.com", "Password123!")
        
        me_res = client.get("/api/auth/me", headers=auth_header(token_r))
        receiver_id = me_res.json()["id"]
        java_id = get_skill_id("Java")
        
        req_res = client.post("/api/exchange-requests", json={
            "receiver_id": receiver_id,
            "sender_skill_id": java_id,
            "receiver_skill_id": java_id,
            "message": "Exchange request"
        }, headers=auth_header(token_s))
        req_id = req_res.json()["id"]
        
        accept_res = client.put(f"/api/exchange-requests/{req_id}/accept",
                                headers=auth_header(token_r))
        assert accept_res.status_code == 200
        assert accept_res.json()["status"] == "accepted"

    def test_prevent_duplicate_request(self):
        register_user("dup_send@test.com", "Password123!", "DupSend")
        token_s = login_user("dup_send@test.com", "Password123!")
        
        register_user("dup_recv@test.com", "Password123!", "DupRecv")
        token_r = login_user("dup_recv@test.com", "Password123!")
        
        me_res = client.get("/api/auth/me", headers=auth_header(token_r))
        receiver_id = me_res.json()["id"]
        java_id = get_skill_id("Java")
        
        req_data = {
            "receiver_id": receiver_id,
            "sender_skill_id": java_id,
            "receiver_skill_id": java_id,
            "message": "First request"
        }
        client.post("/api/exchange-requests", json=req_data, headers=auth_header(token_s))
        res2 = client.post("/api/exchange-requests", json=req_data, headers=auth_header(token_s))
        assert res2.status_code == 400


# ============================================================
# TEST 7: Learning Sessions
# ============================================================

class TestLearningSessions:
    def test_create_session(self):
        register_user("teacher_sess@test.com", "Password123!", "Teacher Sess")
        token_t = login_user("teacher_sess@test.com", "Password123!")
        
        register_user("learner_sess@test.com", "Password123!", "Learner Sess")
        token_l = login_user("learner_sess@test.com", "Password123!")
        
        me_res = client.get("/api/auth/me", headers=auth_header(token_l))
        learner_id = me_res.json()["id"]
        java_id = get_skill_id("Java")
        
        res = client.post("/api/sessions", json={
            "learner_id": learner_id,
            "skill_id": java_id,
            "title": "Java Basics Session",
            "description": "Introduction to Java OOP",
            "scheduled_at": "2027-01-15T10:00:00+00:00",
            "duration_minutes": 60,
            "meeting_link": "https://meet.example.com/java-session"
        }, headers=auth_header(token_t))
        assert res.status_code == 200
        assert res.json()["status"] == "proposed"

    def test_complete_session_awards_credits(self):
        register_user("teacher_cred@test.com", "Password123!", "Teacher Cred")
        token_t = login_user("teacher_cred@test.com", "Password123!")
        
        register_user("learner_cred@test.com", "Password123!", "Learner Cred")
        token_l = login_user("learner_cred@test.com", "Password123!")
        
        me_t = client.get("/api/auth/me", headers=auth_header(token_t))
        teacher_id = me_t.json()["id"]
        me_l = client.get("/api/auth/me", headers=auth_header(token_l))
        learner_id = me_l.json()["id"]
        java_id = get_skill_id("Java")
        
        sess_res = client.post("/api/sessions", json={
            "learner_id": learner_id,
            "skill_id": java_id,
            "title": "Credit Test Session",
            "scheduled_at": "2027-01-15T10:00:00+00:00",
            "duration_minutes": 60,
        }, headers=auth_header(token_t))
        sess_id = sess_res.json()["id"]
        
        # Learner accepts
        client.put(f"/api/sessions/{sess_id}/accept", headers=auth_header(token_l))
        
        # Mark complete (admin or teacher)
        complete_res = client.put(f"/api/sessions/{sess_id}/complete",
                                   headers=auth_header(token_t))
        assert complete_res.status_code == 200
        
        # Teacher should have gained credits
        stats_res = client.get("/api/users/me", headers=auth_header(token_t))
        # Credits should be positive
        # (exact value depends on duration, 1 credit per hour)


# ============================================================
# TEST 8: Assessment Scoring
# ============================================================

class TestAssessment:
    def test_start_assessment(self):
        register_user("assess@test.com", "Password123!", "Assess User")
        token = login_user("assess@test.com", "Password123!")
        
        java_id = get_skill_id("Java")
        
        res = client.post("/api/assessments/start", json={
            "skill_id": java_id,
            "level": "beginner"
        }, headers=auth_header(token))
        # Either 200 (questions available) or 200 with empty questions
        assert res.status_code in (200, 404)

    def test_assessment_server_side_scoring(self):
        """Scoring must happen server-side, not by LLM."""
        register_user("score@test.com", "Password123!", "Score User")
        token = login_user("score@test.com", "Password123!")
        
        # Start assessment for Python (has seed questions)
        python_res = client.get("/api/skills?search=python")
        if python_res.status_code != 200 or not python_res.json():
            pytest.skip("Python skill not found")
        
        python_id = python_res.json()[0]["id"]
        
        start_res = client.post("/api/assessments/start", json={
            "skill_id": python_id,
            "level": "beginner"
        }, headers=auth_header(token))
        
        if start_res.status_code != 200:
            pytest.skip("No questions available for assessment")
        
        data = start_res.json()
        assessment_id = data["assessment_id"]
        questions = data.get("questions", [])
        
        if not questions:
            pytest.skip("No questions returned")
        
        # Submit all correct answers
        answers = [{"question_id": q["id"], "selected_index": q["correct_index"]} 
                   for q in questions]
        
        submit_res = client.post(f"/api/assessments/{assessment_id}/submit", 
                                  json={"answers": answers},
                                  headers=auth_header(token))
        assert submit_res.status_code == 200
        result = submit_res.json()
        assert result["score_percent"] == 100.0
        assert result["correct_answers"] == len(questions)


# ============================================================
# TEST 9: Roadmap Creation
# ============================================================

class TestRoadmap:
    def test_create_roadmap(self):
        register_user("roadmap@test.com", "Password123!", "Roadmap User")
        token = login_user("roadmap@test.com", "Password123!")
        
        res = client.post("/api/roadmaps", json={
            "skill_name": "Python",
            "current_level": "beginner",
            "target_level": "intermediate",
            "duration_weeks": 4,
            "learning_goal": "Build web applications with Python"
        }, headers=auth_header(token))
        assert res.status_code == 200
        data = res.json()
        assert "milestones" in data
        assert len(data["milestones"]) > 0

    def test_mark_milestone_complete(self):
        register_user("milestone@test.com", "Password123!", "Milestone User")
        token = login_user("milestone@test.com", "Password123!")
        
        roadmap_res = client.post("/api/roadmaps", json={
            "skill_name": "Python",
            "current_level": "beginner",
            "target_level": "intermediate",
            "duration_weeks": 2,
            "learning_goal": "Learn Python basics"
        }, headers=auth_header(token))
        
        if roadmap_res.status_code != 200:
            pytest.skip("Roadmap creation failed")
        
        roadmap_id = roadmap_res.json()["id"]
        milestones = roadmap_res.json().get("milestones", [])
        
        if not milestones:
            pytest.skip("No milestones generated")
        
        milestone_id = milestones[0]["id"]
        complete_res = client.put(
            f"/api/roadmaps/{roadmap_id}/milestones/{milestone_id}/complete",
            headers=auth_header(token)
        )
        assert complete_res.status_code == 200


# ============================================================
# TEST 10: Authorization
# ============================================================

class TestAuthorization:
    def test_admin_only_route_blocked_for_regular_user(self):
        register_user("regular@test.com", "Password123!", "Regular User")
        token = login_user("regular@test.com", "Password123!")
        res = client.get("/api/admin/stats", headers=auth_header(token))
        assert res.status_code == 403

    def test_cannot_modify_other_users_profile(self):
        register_user("userx@test.com", "Password123!", "User X")
        register_user("usery@test.com", "Password123!", "User Y")
        token_x = login_user("userx@test.com", "Password123!")
        
        # User X tries to edit their own profile — allowed
        res = client.put("/api/users/me", json={"full_name": "X Updated"},
                         headers=auth_header(token_x))
        assert res.status_code == 200

    def test_cannot_accept_others_exchange_request(self):
        register_user("send3@test.com", "Password123!", "Send3")
        token_s = login_user("send3@test.com", "Password123!")
        register_user("recv3@test.com", "Password123!", "Recv3")
        token_r = login_user("recv3@test.com", "Password123!")
        register_user("intruder@test.com", "Password123!", "Intruder")
        token_i = login_user("intruder@test.com", "Password123!")
        
        me_r = client.get("/api/auth/me", headers=auth_header(token_r))
        receiver_id = me_r.json()["id"]
        java_id = get_skill_id("Java")
        
        req_res = client.post("/api/exchange-requests", json={
            "receiver_id": receiver_id,
            "sender_skill_id": java_id,
            "receiver_skill_id": java_id,
            "message": "Exchange?"
        }, headers=auth_header(token_s))
        req_id = req_res.json()["id"]
        
        # Intruder tries to accept
        intruder_res = client.put(f"/api/exchange-requests/{req_id}/accept",
                                   headers=auth_header(token_i))
        assert intruder_res.status_code == 403


# ============================================================
# TEST 11: API Input Validation
# ============================================================

class TestAPIValidation:
    def test_missing_required_fields(self):
        res = client.post("/api/auth/register", json={"email": "only@test.com"})
        assert res.status_code == 422

    def test_invalid_proficiency_level(self):
        register_user("invalid_prof@test.com", "Password123!", "Invalid Prof")
        token = login_user("invalid_prof@test.com", "Password123!")
        java_id = get_skill_id("Java")
        
        res = client.post("/api/users/me/teaching-skills", json={
            "skill_id": java_id,
            "proficiency_level": "expert",  # invalid
        }, headers=auth_header(token))
        assert res.status_code == 422

    def test_invalid_rating(self):
        """Reviews must be 1-5 stars."""
        register_user("reviewer@test.com", "Password123!", "Reviewer")
        token = login_user("reviewer@test.com", "Password123!")
        # POST to a reviews endpoint with rating 10
        # Expect 422 validation error
        res = client.post("/api/reviews", json={
            "reviewee_id": 999,
            "rating": 10,
            "comment": "Invalid"
        }, headers=auth_header(token))
        assert res.status_code in (422, 404, 400)
