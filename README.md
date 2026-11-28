# SkillSwap AI

<div align="center">

**Learn Anything. Teach Everything.**

An AI-powered peer-to-peer skill exchange platform where users teach what they know and learn what they want — without spending money.

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=flat-square)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-336791?style=flat-square)](https://www.postgresql.org/)
[![AI](https://img.shields.io/badge/AI-Sentence_Transformers-orange?style=flat-square)](https://www.sbert.net/)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [AI Matching Engine](#ai-matching-engine)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Docker Deployment](#docker-deployment)

---

## Overview

SkillSwap AI is a full-stack web application that connects people who want to exchange skills. User A can teach Java and wants to learn Photoshop; User B can teach Photoshop and wants to learn Java. The AI matching engine identifies them as compatible learning partners and recommends them to each other.

**No money changes hands. Only knowledge.**

---

## Features

| Module | Description |
|--------|-------------|
| 🤖 **AI Matching Engine** | Semantic skill matching using Sentence Transformers + cosine similarity |
| 👤 **User Profiles** | Full onboarding, skill management, availability settings |
| 🔄 **Exchange Requests** | Send, accept, reject skill exchange requests |
| 💬 **Real-time Chat** | WebSocket-based one-to-one messaging |
| 📅 **Learning Sessions** | Schedule, manage and track sessions with time credit awards |
| 📊 **Skill Assessment** | AI-generated MCQ assessments with server-side scoring |
| 🗺️ **Learning Roadmaps** | AI-powered weekly learning plans with milestone tracking |
| 🤖 **AI Assistant** | Gemini-powered learning chatbot |
| 📈 **Analytics** | Learning progress charts and improvement recommendations |
| 🌐 **Community** | Posts, discussions, comments and likes |
| ⏱️ **Time Credits** | 1 teaching hour = 1 time credit system |
| 🔐 **Admin Dashboard** | User management, moderation, platform analytics |

---

## Technology Stack

### Frontend
- **React.js** + Vite
- **Tailwind CSS** (purple/navy design system)
- **React Router** for navigation
- **Axios** for API calls
- **Recharts** for analytics charts
- **Lucide React** for icons
- **React Hot Toast** for notifications

### Backend
- **FastAPI** (Python 3.12)
- **SQLAlchemy 2.0** ORM
- **Alembic** migrations
- **WebSockets** for real-time chat
- **JWT** authentication (python-jose)
- **bcrypt** password hashing
- **SlowAPI** rate limiting

### Database
- **PostgreSQL 16** (23 normalized tables)

### AI/ML
- **Sentence Transformers** (`all-MiniLM-L6-v2`) for semantic embeddings
- **Scikit-learn** cosine similarity
- **Hybrid recommendation algorithm** (6-factor weighted scoring)
- **Google Gemini API** for chatbot, assessment generation, and roadmaps

---

## Project Structure

```
skillswap-AI/
├── frontend/              # React + Vite application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components (20+ pages)
│   │   ├── layouts/       # DashboardLayout, Navbar
│   │   ├── context/       # AuthContext
│   │   ├── services/      # Axios API client
│   │   ├── hooks/         # Custom React hooks
│   │   └── utils/         # Date, skill, validator utilities
│   └── package.json
│
├── backend/               # FastAPI application
│   ├── app/
│   │   ├── api/           # 12 route modules
│   │   ├── ai/            # 6 AI/ML modules
│   │   │   ├── matching_engine.py    ← Core AI matching
│   │   │   ├── recommendation.py
│   │   │   ├── skill_assessment.py
│   │   │   ├── roadmap_generator.py
│   │   │   ├── chatbot.py
│   │   │   └── progress_analyzer.py
│   │   ├── models/        # SQLAlchemy models (23 tables)
│   │   ├── schemas/       # Pydantic v2 schemas
│   │   ├── core/          # Config, security, dependencies
│   │   └── main.py
│   ├── alembic/           # Database migrations
│   ├── requirements.txt
│   └── .env.example
│
├── database/
│   ├── schema.sql         # Full PostgreSQL schema
│   └── seed_data.sql      # Categories, skills, test users
│
├── tests/
│   └── test_api.py        # Complete integration test suite
│
├── docker-compose.yml     # Full stack Docker deployment
└── README.md
```

---

## Quick Start

### Prerequisites

- **Python 3.12+**
- **Node.js 18+** and npm
- **PostgreSQL 14+** (or Docker)

---

## Environment Configuration

### 1. Backend Environment

Copy the example environment file:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
# Required: PostgreSQL connection string
DATABASE_URL=postgresql://skillswap_user:your_password@localhost:5432/skillswap_db

# Required: Change this to a random 32+ character string in production
SECRET_KEY=your-very-long-random-secret-key-here

# JWT settings
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# Optional: Gemini API for AI Assistant, roadmap generation, and assessment questions
# Get your key at: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your-gemini-api-key-here

# Environment
ENVIRONMENT=development
```

> **Note:** The application runs without `GEMINI_API_KEY`. Without it:
> - AI Assistant shows a configuration message
> - Assessment questions use built-in static questions
> - Roadmaps use template-based generation
> - All other features (matching, exchange, chat, etc.) work normally

---

## Database Setup

### Option 1: Docker (Recommended)

```bash
# Start only the database
docker-compose up db -d

# Wait for it to be ready, then run migrations
cd backend
alembic upgrade head
```

### Option 2: Manual PostgreSQL

```sql
-- Connect as postgres superuser
CREATE USER skillswap_user WITH PASSWORD 'your_password';
CREATE DATABASE skillswap_db OWNER skillswap_user;
GRANT ALL PRIVILEGES ON DATABASE skillswap_db TO skillswap_user;
```

Then run the schema and seed:

```bash
psql -U skillswap_user -d skillswap_db -f database/schema.sql
psql -U skillswap_user -d skillswap_db -f database/seed_data.sql
```

Or use Alembic migrations:

```bash
cd backend
alembic upgrade head
```

### Default Test Accounts (from seed data)

| Email | Password | Role |
|-------|----------|------|
| `admin@skillswap.ai` | `Admin123!` | Administrator |
| `demo@skillswap.ai` | `Demo123!` | Regular User |

---

## Running the Application

### Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Start the backend server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: **http://localhost:8000**  
Swagger UI docs: **http://localhost:8000/docs**

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will be available at: **http://localhost:5173**

---

## AI Matching Engine

The matching engine is located at `backend/app/ai/matching_engine.py`.

### Scoring Formula

```
Total Compatibility Score (0-100%) = 
  Skill Compatibility    × 35%  (semantic cosine similarity, both directions)
  Proficiency Suitability × 20%  (teacher level vs learner goal level)
  Learning Goal Similarity × 15%  (embedding similarity of learning interests)
  Availability Compatibility × 15%  (overlapping time slots)
  Reliability & Reviews   × 10%  (normalized average rating)
  Language Compatibility  ×  5%  (shared language fraction)
```

### Mutual Match Rule

A match is only recommended if **both directions** satisfy a similarity threshold (0.25):
- User A must teach something User B wants to learn
- User B must teach something User A wants to learn

Scores are never random or hardcoded — they are computed from live database data and semantic embeddings.

### Triggering a Match Refresh

```bash
# API endpoint (authenticated)
POST /api/matches/refresh
Authorization: Bearer <token>
```

---

## API Documentation

After starting the backend, visit:

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, receive JWT |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/matches` | Get AI matches |
| POST | `/api/matches/refresh` | Re-run matching engine |
| POST | `/api/exchange-requests` | Send exchange request |
| PUT | `/api/exchange-requests/{id}/accept` | Accept request |
| GET | `/api/conversations` | List conversations |
| WS | `/api/ws/chat/{id}?token=...` | Real-time WebSocket chat |
| POST | `/api/sessions` | Create learning session |
| PUT | `/api/sessions/{id}/complete` | Mark complete (awards credits) |
| POST | `/api/assessments/start` | Start skill assessment |
| POST | `/api/assessments/{id}/submit` | Submit answers (server-side scoring) |
| POST | `/api/roadmaps` | Generate learning roadmap |
| POST | `/api/ai/chat` | AI Learning Assistant |
| GET | `/api/admin/stats` | Platform statistics (admin) |

---

## Testing

```bash
cd backend

# Run all tests
pytest ../tests/test_api.py -v

# Run specific test class
pytest ../tests/test_api.py::TestAIMatching -v

# Run with coverage
pytest ../tests/test_api.py -v --cov=app --cov-report=html
```

### Test Coverage

- ✅ User registration (valid, duplicate, invalid email, weak password)
- ✅ Authentication (login, wrong password, protected routes, missing token)
- ✅ Profile updates
- ✅ Skill management (add, duplicate prevention, invalid proficiency)
- ✅ AI matching (mutual match detection, score range validation)
- ✅ Exchange requests (send, accept, duplicate prevention, authorization)
- ✅ Learning sessions (create, accept, complete, credit awards)
- ✅ Assessment scoring (server-side, correct answer validation)
- ✅ Roadmap creation and milestone completion
- ✅ Authorization (admin-only routes, cross-user modification prevention)
- ✅ API input validation

### Complete User Journey Test

The `TestAIMatching` class tests the full scenario from the requirements:

1. User A registers → adds Java (teach) + Photoshop (learn)
2. User B registers → adds Photoshop (teach) + Java (learn)
3. AI engine runs → identifies mutual match
4. Compatibility score computed from real embeddings (not random)

---

## Docker Deployment

```bash
# Start the full stack
docker-compose up --build

# Services:
# - PostgreSQL: localhost:5432
# - Backend API: localhost:8000
# - Frontend: localhost:3000
```

Set your `GEMINI_API_KEY` in the environment before running:

```bash
export GEMINI_API_KEY=your-key-here
docker-compose up --build
```

---

## Security Notes

- Passwords are hashed with **bcrypt** (passlib) — plaintext passwords are never stored
- JWT tokens expire after 60 minutes (configurable)
- SQL injection is prevented by **SQLAlchemy ORM** parameterized queries
- **CORS** is configured to allow only localhost origins in development
- **Rate limiting** applied to auth endpoints via SlowAPI
- API keys and credentials are loaded from environment variables — never committed
- File uploads are validated for type and size
- WebSocket connections require a valid JWT token

---

## Acknowledgements

- [Sentence Transformers](https://www.sbert.net/) — `all-MiniLM-L6-v2` model
- [FastAPI](https://fastapi.tiangolo.com/) — Backend framework
- [Google Gemini](https://ai.google.dev/) — AI assistant and content generation
- [Tailwind CSS](https://tailwindcss.com/) — Styling
- [Recharts](https://recharts.org/) — Data visualisation

---

<div align="center">
Built with ❤️ — SkillSwap AI — Your Skills. Their Knowledge. Endless Possibilities.
</div>
