# SignBridge

**AI-Powered Deaf Accessibility & Communication Platform**

SignBridge is a full-stack accessibility platform designed to bridge communication between **Deaf**, **Hard-of-Hearing**, and **Hearing** people through real-time Indian Sign Language (ISL) recognition, structured learning, and accessible communication workflows.

---

## 1. Project Objectives

- **Real-Time Sign Language Recognition:** Translate sign language gestures into text and speech using computer vision and deep learning.
- **Two-Way Communication:** Enable seamless interaction between Deaf/Hard-of-Hearing users and Hearing users.
- **Accessibility-First Design:** Provide a responsive, high-contrast, WCAG 2.2 AA-aligned interface.
- **Modular Architecture:** Keep `frontend/`, `backend/`, and `ml/` cleanly separated for independent scaling.

---

## 2. Project Planning & Roadmap

| Feature | Status | Scope |
|---|---|---|
| **Feature 01: Project Foundation** | Done | Monorepo (`frontend/`, `backend/`, `ml/`, `docs/`), FastAPI `/api/health`, PostgreSQL + Alembic, Next.js App Router, `.env.example` |
| **Feature 02: Complete Homepage** | Done | Soft lavender & blue theme, sticky `Navbar`, `HeroSection` with ISL illustration, `QuickAccessSection` (6 cards), anchor sections |
| **Feature 03: Authentication System** | Done | Argon2 hashing, JWT + HttpOnly cookies, RBAC (`User`, `Teacher`, `Employer`, `Moderator`, `Administrator`), `/register`, `/login`, `/forgot-password`, `/reset-password`, `/profile-setup` |
| **Feature 04: User Dashboard** | Done | Protected `/dashboard`, sticky sidebar & mobile drawer, header + search + profile dropdown, welcome banner, learning progress, activities, notifications, recommendations, accessibility shortcuts |
| **Feature 05: Accessibility Settings** | Done | `/dashboard/settings/accessibility`, global `AccessibilityProvider`, Light/Dark/System themes, High Contrast, Font Size/Family/Spacing/Line Height, Captions, Reduce Motion, Large Touch Targets, `GET`/`PUT /api/users/accessibility-settings` |
| **Feature 06: Smart Communication** | Done | `/dashboard/communication`, Speech-to-Text (`SpeechRecognition`), Text-to-Speech (`SpeechSynthesis`), Two-Way Conversation View, Explicit Session History (`POST`/`GET`/`DELETE /api/communication/sessions`) |
| **Feature 07: ISL Learning Academy** | Done | `/dashboard/isl-academy`, Beginner/Intermediate/Advanced ISL courses, A–Z two-handed alphabet studio, lesson player, quiz engine, progress tracking, achievements & downloadable certificates (`/api/isl/*`) |
| **Feature 09: AI ISL Recognition** | Done | `/dashboard/ai-sign-recognition`, webcam integration, PyTorch + MediaPipe landmark pipeline (`ml/isl_recognition/`), `/api/sign-recognition/*`, explicit session history |
| **Feature 10: Accessible Education Portal** | Done | `/dashboard/education`, Student & Teacher RBAC experiences, course management, assignments, submissions, grading, announcements & notifications (`/api/education/*`) |
| **Feature 11: Accessible Career Hub** | Done | `/dashboard/career`, job discovery & saving, applications & withdrawal, resume builder & download, rule-based guidance, interview prep, Employer Studio (`/api/career/*`) |
| **Feature 12: Emergency Assistance** | Done | `/dashboard/emergency`, explicit SOS confirmation, trusted contacts, optional geolocation, English/Hindi templates, expiring acknowledgement tokens (`/api/emergency/*`) |
| **Feature 13: Community & Social Network** | Done | `/dashboard/community`, social feed, likes/comments/replies, follow/block, public & private groups, events, saved posts, reporting (`/api/community/*`) |
| **Feature 14: Messaging & Notifications** | Done | `/dashboard/messages` & `/dashboard/notifications`, authenticated WebSocket (`WS /api/ws/{id}`), 1-to-1 & group chat, read receipts, TTS playback, notification center & preferences (`/api/messages/*`, `/api/notifications/*`) |
| **Feature 15: Admin Dashboard** | Done | `/admin`, strict `Administrator` RBAC, 12-section console, user/role management with last-admin protection, verifications, course & community moderation, AI/emergency monitoring, audit logs (`/api/admin/*`) |
| **Feature 16: Production Readiness** | Done | Security & IDOR tests (`test_security.py`), multi-stage non-root `Dockerfile`s, `docker-compose.prod.yml`, GitHub Actions CI (`.github/workflows/ci.yml`), structured logging, frontend `/api/health` |
| **Feature 17: Live Video Communication** | Done | `/dashboard/live-communication`, `/room/[roomId]`, `/history`, `/settings`, WebRTC `RTCPeerConnection` + STUN/TURN config, authenticated `WS /api/ws/video/{id}` signaling, secure invitations, interpreter requests (`/api/video-meetings/*`) |
| **Feature 18: AI Multilingual Translator** | Done | `/dashboard/translator`, `/conversation`, `/history`, `/favorites`, `/settings`, 15-language capability registry, configurable provider abstraction (`TRANSLATION_PROVIDER`), TTS playback, history & phrases (`/api/translator/*`) |
| **Feature 19: 3D ISL Avatar Studio** | Done | `/dashboard/isl-avatar`, `/studio`, `/explore`, `/practice`, `/favorites`, `/history`, `/settings`, Three.js articulated 3D human avatar, keyframe ISL animation playback, camera/speed/theme controls, practice & favorites (`/api/isl-avatar/*`) |
| **Feature 20: Smart ISL Practice & AI Feedback** | Done | `/dashboard/isl-practice`, `/session`, `/lessons`, `/progress`, `/history`, `/settings`, 3D avatar reference + local webcam practice, structured hand visibility/configuration/movement feedback (`/api/isl-practice/*`) |
| **Feature 21: Smart Sound & Environment Alerts** | Done | `/dashboard/sound-alerts`, `/live`, `/history`, `/settings`, `/devices`, explicit microphone monitoring, Web Audio RMS meter, configurable model status (`SOUND_MODEL_PROVIDER`), visual/vibration alert preferences (`/api/sound-alerts/*`) |
| **Feature 05+: Upcoming** | Planned | Real-time AI Sign-to-Text Studio, ISL Academy courses, Sign Dictionary, Career Hub |

---

## 3. Technology Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Python, FastAPI, SQLAlchemy 2.x, Pydantic, Alembic, Uvicorn
- **Security:** Argon2 (`argon2-cffi`), PyJWT, HttpOnly Cookies, Rate Limiting
- **Database:** PostgreSQL 16 (with SQLite option for quick local testing)
- **AI / ML (`ml/`):** Python, OpenCV, MediaPipe, PyTorch

---

## 4. Folder Structure

```text
SIGNBRIDGE/
├── frontend/                  # Next.js App Router (TypeScript + Tailwind CSS)
│   ├── src/
│   │   ├── app/               # /, /login, /register, /forgot-password, /reset-password, /profile-setup, /dashboard
│   │   ├── components/        # Reusable layout, home, auth, and dashboard components
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # API client (apiFetch) & utilities
│   │   └── types/             # TypeScript interfaces
│   └── .env.example
├── backend/                   # FastAPI REST API
│   ├── app/
│   │   ├── api/routes/        # health, auth, users, dashboard, notifications
│   │   ├── core/              # config, database, security, rate_limit, exceptions
│   │   ├── models/            # SQLAlchemy ORM models
│   │   ├── repositories/      # Database access layer
│   │   ├── schemas/           # Pydantic schemas
│   │   ├── services/          # Business logic
│   │   └── main.py            # FastAPI entry point
│   ├── alembic/               # Database migrations
│   ├── tests/                 # Pytest test suite
│   ├── requirements.txt
│   └── .env.example
├── ml/                        # Isolated AI/ML workspace (OpenCV, MediaPipe, PyTorch)
├── docs/                      # Architecture documentation
├── docker-compose.yml         # Local PostgreSQL 16 service
└── README.md
```

---

## 5. Local Setup & Running

### Prerequisites
- **Node.js** 20+ and **npm** 10+
- **Python** 3.11+
- **PostgreSQL** 16+ (or Docker Desktop)

### Backend Startup
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- **API Docs (Swagger):** `http://localhost:8000/docs`
- **Health Check:** `GET http://localhost:8000/api/health`

### Frontend Startup
```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```
- **App URL:** `http://localhost:3000`

---

## 6. Key API Endpoints

### Authentication & Profile
- `POST /api/auth/register` — Register user & set HttpOnly session cookies
- `POST /api/auth/login` — Authenticate user & issue session cookies
- `POST /api/auth/logout` — Revoke session & clear cookies
- `POST /api/auth/forgot-password` — Request password reset token
- `POST /api/auth/reset-password` — Reset password with token
- `GET /api/auth/me` — Get authenticated user, profile & roles
- `PUT /api/users/profile` — Update profile & accessibility preferences

### Dashboard & Notifications
- `GET /api/dashboard/overview` — User profile, learning summary & unread count
- `GET /api/dashboard/activities` — Recent user activities
- `GET /api/dashboard/recommendations` — Personalized recommendations
- `GET /api/notifications` — User notifications
- `PATCH /api/notifications/{id}/read` — Mark notification as read

---

## 7. Testing

### Backend (Pytest)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend (Lint & Build)
```powershell
cd frontend
npm run lint
npm run build
```
