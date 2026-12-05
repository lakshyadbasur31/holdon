# HoldOn Live

**Pause. Breathe. Break the pressure.**

HoldOn Live is an AI-powered scam intervention platform designed to help elderly users, students, job seekers, and everyday smartphone owners recognise psychological manipulation during suspicious calls and take safe action before losing money or revealing sensitive information.

## Key Features
- **Live Call Monitor**: Web Speech API (`en-IN` default where supported) + paste-text fallback with speakerphone guidance.
- **Pressure Ring (0–10)**: Animated circular risk meter (`LOW`, `CAUTION`, `HIGH`, `CRITICAL`) with idempotent scoring.
- **Five Tactic Detectors**: Live indicators for Authority, Urgency, Secrecy, Money / Data, and Isolation.
- **Five-Stage Scam Playbook**: Horizontal/vertical tracker (`Contact → Accusation → Isolation → Verification → Payment`) supporting out-of-order escalation.
- **Next Move Prediction**: Local fallback + optional opt-in Gemini contextual analysis.
- **Scam Evidence Timeline**: Explainable, chronological log of flagged phrases and risk contributions.
- **Pressure Breaker**: Signature intervention screen with a 10-second guided breathing circle, exit script, Trusted Circle SOS, and 1930 helpline action.
- **Demo Call Simulator**: 14-utterance fictional Indian digital-arrest call simulation running through the same detection engine.
- **AI Drill Mode**: 6-turn interactive scam training with **Cool Head Score / 100** (Gemini API + deterministic scripted fallback).
- **Trusted Circle, Verify Before You Trust, Recovery Mode, Privacy Guardian, and Settings/About**.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Lucide React
- **Backend**: Node.js, Express.js, server-side Google Gemini API integration
- **Storage**: LocalStorage only for non-sensitive preferences and Trusted Circle contacts (never stores raw audio or transcripts)

## Local Development

1. Copy `.env.example` to `.env` and optionally add your `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run both frontend (`http://localhost:5173`) and backend (`http://localhost:3001`):
   ```bash
   npm run dev
   ```
4. Run detection engine unit tests & production build:
   ```bash
   npm run test:engine
   npm run build
   ```

## Deployment
- **Frontend (Vercel)**: Build command `npm run build`, output directory `dist`. Set `VITE_API_BASE_URL` if pointing to a separate backend host.
- **Backend (Render / Railway / Fly.io)**: Start command `npm run dev:server` with `GEMINI_API_KEY` set as a server environment variable.
