# SkillSwap AI — API Documentation

## Base URL

```
http://localhost:8000/api
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <access_token>
```

Obtain a token via `POST /api/auth/login`.

---

## Endpoints Overview

### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | No | Register a new user |
| POST | `/auth/login` | No | Login and receive JWT token |
| GET | `/auth/me` | Yes | Get current user profile |

### User Management

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/users/{id}` | Yes | View a user's public profile |
| PUT | `/users/me` | Yes | Update own profile |
| POST | `/users/me/avatar` | Yes | Upload profile image |
| GET | `/users/me/notifications` | Yes | List notifications |
| PUT | `/users/me/notifications/{id}/read` | Yes | Mark notification read |

### Skills

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/skills/categories` | No | List all 14 skill categories |
| GET | `/skills` | No | List/search skills |
| POST | `/skills` | Yes | Create a custom skill |
| GET | `/users/me/teaching-skills` | Yes | List my teaching skills |
| POST | `/users/me/teaching-skills` | Yes | Add a teaching skill |
| DELETE | `/users/me/teaching-skills/{id}` | Yes | Remove a teaching skill |
| GET | `/users/me/learning-skills` | Yes | List my learning skills |
| POST | `/users/me/learning-skills` | Yes | Add a learning skill |
| DELETE | `/users/me/learning-skills/{id}` | Yes | Remove a learning skill |
| POST | `/users/me/availability` | Yes | Set availability slots |
| POST | `/users/me/languages` | Yes | Add a language |

### AI Matching

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/matches` | Yes | Get ranked AI matches |
| POST | `/matches/refresh` | Yes | Re-run matching engine |
| GET | `/matches/{id}` | Yes | Get match detail |

### Exchange Requests

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/exchange-requests` | Yes | Send an exchange request |
| GET | `/exchange-requests` | Yes | List received requests |
| GET | `/exchange-requests/sent` | Yes | List sent requests |
| PUT | `/exchange-requests/{id}/accept` | Yes | Accept a request |
| PUT | `/exchange-requests/{id}/reject` | Yes | Reject a request |
| PUT | `/exchange-requests/{id}/cancel` | Yes | Cancel (sender only) |

### Chat

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/conversations` | Yes | List conversations |
| POST | `/conversations/{user_id}` | Yes | Start/get conversation |
| GET | `/conversations/{id}/messages` | Yes | Get message history |
| WS | `/ws/chat/{conv_id}?token=` | JWT | Real-time WebSocket |

### Learning Sessions

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/sessions` | Yes | Create a session |
| GET | `/sessions` | Yes | List sessions |
| PUT | `/sessions/{id}/accept` | Yes | Accept a session |
| PUT | `/sessions/{id}/complete` | Yes | Mark complete (awards credits) |
| PUT | `/sessions/{id}/cancel` | Yes | Cancel a session |

### Assessments

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/assessments/start` | Yes | Start an assessment |
| POST | `/assessments/{id}/submit` | Yes | Submit answers (server-side scoring) |
| GET | `/assessments` | Yes | List assessment history |

### Roadmaps

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/roadmaps` | Yes | Generate a roadmap |
| GET | `/roadmaps` | Yes | List my roadmaps |
| GET | `/roadmaps/{id}` | Yes | Get roadmap + milestones |
| PUT | `/roadmaps/{id}/milestones/{mid}/complete` | Yes | Mark milestone complete |

### Community

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/community/posts` | Yes | List posts |
| POST | `/community/posts` | Yes | Create a post |
| POST | `/community/posts/{id}/like` | Yes | Toggle like |
| POST | `/community/posts/{id}/comments` | Yes | Add comment |
| POST | `/community/posts/{id}/report` | Yes | Report a post |

### AI Features

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/ai/chat` | Yes | AI Learning Assistant (Gemini) |
| GET | `/ai/recommend-skills` | Yes | Skill recommendations |
| GET | `/ai/progress-analysis` | Yes | Progress analysis |

### Admin (admin role required)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/stats` | Admin | Platform statistics |
| GET | `/admin/users` | Admin | List all users |
| PUT | `/admin/users/{id}/toggle-active` | Admin | Enable/disable user |
| GET | `/admin/reports` | Admin | List reports |
| PUT | `/admin/reports/{id}/resolve` | Admin | Resolve a report |
| GET | `/admin/time-credits` | Admin | List credit transactions |

---

## Example Requests

### Register a User

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "SecurePass123!",
    "full_name": "Alice Smith"
  }'
```

### Add a Teaching Skill

```bash
curl -X POST http://localhost:8000/api/users/me/teaching-skills \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "skill_id": 1,
    "proficiency_level": "advanced",
    "description": "5 years of Java development",
    "years_experience": 5.0
  }'
```

### Get AI Matches

```bash
curl -X GET http://localhost:8000/api/matches \
  -H "Authorization: Bearer <token>"
```

### WebSocket Chat

```javascript
const ws = new WebSocket(`ws://localhost:8000/api/ws/chat/1?token=${accessToken}`);

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  console.log(msg.content, msg.sender_id, msg.created_at);
};

ws.send(JSON.stringify({ content: "Hello!" }));
```

---

## Error Responses

All errors follow the format:

```json
{
  "detail": "Human-readable error message"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation failed |
| 401 | Unauthorized — missing or invalid token |
| 403 | Forbidden — insufficient permissions |
| 404 | Resource not found |
| 422 | Unprocessable entity — invalid request body |
| 429 | Too many requests — rate limited |
| 500 | Internal server error |
