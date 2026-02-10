# World Cup 2026 AI Fan Guide — Backend API

> FastAPI + MongoDB + Railway.app · Python 3.11+

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | **FastAPI** (async, OpenAPI auto-docs) |
| Database | **MongoDB Atlas** via Motor (async driver) |
| Auth | **JWT** (access + refresh tokens) + **Google OAuth 2.0** |
| AI Engine | **Elo ratings + Poisson model + Monte Carlo simulation** |
| Deploy | **Railway.app** (Docker) or Vercel (serverless) |

---

## API Overview

| Module | Base Path | Description |
|--------|-----------|-------------|
| Auth | `/auth` | Register, Login, Refresh, Google OAuth, Profile |
| AI Predictions | `/predictions` | Matches, analysis, user predictions, tournament simulator |
| City Guide | `/cities` | Host city info, transport, fan zones, attractions |
| Leaderboard & Social | `/social` | Global rankings, private leagues, achievement badges |

Interactive docs at `http://localhost:8000/docs`

---

## Quick Start

```bash
# 1. Install
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# 2. Configure
cp .env.example .env
# Edit .env — set MONGODB_URL and SECRET_KEY

# Generate a strong JWT secret:
openssl rand -hex 32

# 3. Run
uvicorn main:app --reload --port 8000
```

---

## Deploy to Railway

1. Push to GitHub
2. New Project on railway.app → Deploy from GitHub
3. Add MongoDB plugin (or use MongoDB Atlas connection string)
4. Set env vars: `MONGODB_URL`, `SECRET_KEY`, `CORS_ORIGINS`
5. Railway detects the `Dockerfile` and deploys automatically

---

## Key Endpoints

```
POST /auth/register                    Create account
POST /auth/login                       Get JWT tokens
GET  /auth/google                      Google OAuth login
GET  /auth/me                          Current user profile

GET  /predictions/matches              All matches + AI predictions
GET  /predictions/quick-predict        Instant AI prediction (any 2 teams)
POST /predictions/simulate             Monte Carlo tournament simulation (up to 100k runs)
POST /predictions/my-predictions       Submit prediction (requires auth)

GET  /cities/                          All 16 host cities
GET  /cities/{city}                    Full city guide
GET  /cities/{city}/transport          Transport options

GET  /social/leaderboard               Global rankings
POST /social/leagues                   Create private league
POST /social/leagues/join              Join with invite code
GET  /social/badges                    Achievement badges
```

---

## AI Engine

The prediction engine uses three layers:

1. **Elo Ratings** — FIFA-calibrated for all 32 teams, with host nation advantage
2. **Match Probabilities** — Win/Draw/Away via Elo expected score + stage draw factor
3. **Monte Carlo Simulation** — Up to 100,000 full tournament simulations, results cached 1 hour

Points: 10 for correct outcome + 5 bonus for exact score.

---

## Security

- Passwords: **bcrypt** hashed
- Tokens: **JWT** (60 min access / 30 day refresh)
- CORS: configured allow-list only
- Not a betting platform

