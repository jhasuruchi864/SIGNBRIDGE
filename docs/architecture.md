# SignBridge Architecture Overview

SignBridge is structured as a modular monorepo with clear separation of concerns:

- `frontend/` — Next.js (App Router, TypeScript, Tailwind CSS, shadcn/ui conventions, Lucide Icons)
- `backend/` — FastAPI REST API (SQLAlchemy, Pydantic, Alembic, PostgreSQL)
- `ml/` — Isolated AI/ML workspace (OpenCV, MediaPipe, PyTorch)
- `docs/` — Architecture, API, and feature documentation
