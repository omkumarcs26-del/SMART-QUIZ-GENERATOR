# Smart Quiz Generator

> **Turn Your Notes Into Knowledge. Learn Through Play.**

Smart Quiz Generator is a full-stack AI educational quiz and active-recall gaming platform built with React, TypeScript, Tailwind CSS, Express.js, MongoDB Atlas (Mongoose), Recharts, and the Google Gemini API (`@google/genai`).

---

## Core Features

- **Note-Grounded AI Quiz Generation:** Paste course notes, pick 5 / 10 / 15 questions and Easy / Medium / Hard difficulty. Two-pass Gemini structured JSON generation + programmatic grounding validation rejects empty/insufficient notes and prevents duplicate or unsupported questions.
- **Protected Quiz Taking & Server-Side Grading:** Answer keys (`correct_index` and `explanation`) are stripped before submission. Scores, unanswered counts, and duplicate-submission locks are enforced on the server.
- **Mistake Review with Note Excerpts:** Review every answer alongside simple explanations and relevant excerpts from your original notes.
- **Student Dashboard (Recharts):** Real database KPIs, Learning Activity accuracy chart, recent quizzes, attempts, and unlocked milestones.
- **Quiz Arena (5 Playable Games):**
  1. **Speed Challenge** — 60-second sprint with streak multipliers
  2. **Daily Quiz** — Daily 5-question challenge with duplicate completion prevention
  3. **Survival Quiz** — 3-shield endurance mode
  4. **Topic Battle** — Deck-based duel tracking personal bests per topic
  5. **Flashcard Challenge** — Reveal answers, self-assess mastery, and save progress

---

## Project Structure

```text
├── server.ts                  # Express + Vite/Production static server
├── server/
│   ├── auth.ts                # HMAC session tokens, HttpOnly cookies, CSRF checks
│   ├── db.ts                  # MongoDB Atlas (Mongoose) + local persistent JSON store
│   ├── gemini.ts              # Gemini structured JSON generation & grounding audit
│   ├── models.ts              # Mongoose schemas & indexes
│   ├── routes.ts              # REST API endpoints (/api/*)
│   ├── seed.ts                # Standalone database seed script
│   └── seedData.ts            # Initial academic decks & demo student data
├── shared/
│   ├── types.ts               # Shared TypeScript interfaces
│   ├── quizValidation.ts      # Pure validation, grounding & scoring engine
│   ├── gameRules.ts           # Pure Quiz Arena game rules
│   └── quizValidation.test.ts # Automated unit tests (node:test)
├── src/
│   ├── App.tsx                # SPA state & routing
│   ├── lib/api.ts             # Typed REST API client
│   └── components/            # Modular UI & 5 Quiz Arena game components
└── docs/
    ├── PRD.md                 # Product Requirements Document
    ├── PROJECT_REPORT.md      # Complete Academic Project Report
    └── VIVA_PREPARATION.md    # Viva Q&A guide
```

---

## Local Setup & Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values (never commit `.env`):
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   MONGODB_URI="mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/smart_quiz_generator?retryWrites=true&w=majority"
   JWT_SECRET="replace-with-long-random-secret"
   PORT=3000
   ```
   *Note: If `MONGODB_URI` is left blank locally, the server automatically stores records in `data/smart-quiz-db.json` so all features persist locally.*

3. **Seed initial study decks (optional — also runs automatically on server boot):**
   ```bash
   npm run seed
   ```
   Demo Student credentials: `student@smartquiz.edu` / `SmartQuiz2026!`

4. **Run automated unit tests:**
   ```bash
   npm test
   ```

5. **Start the full-stack development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

---

## REST API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health, storage driver, AI readiness |
| `POST` | `/api/auth/register` | Register student or peer tutor account |
| `POST` | `/api/auth/login` | Sign in with email & password |
| `POST` | `/api/auth/demo` | Sign in as seeded evaluation student |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/auth/session` | Quietly check current session state |
| `POST` | `/api/quizzes/generate` | Validate notes & generate Gemini preview |
| `POST` | `/api/quizzes` | Save generated quiz & questions to DB |
| `GET` | `/api/quizzes` | List user's saved quizzes |
| `GET` | `/api/quizzes/:id` | Fetch quiz for attempt (hides answers) |
| `DELETE` | `/api/quizzes/:id` | Delete quiz owned by user |
| `POST` | `/api/quizzes/:id/attempts` | Grade answers server-side & save attempt |
| `GET` | `/api/attempts/:id/results` | Fetch attempt summary & breakdown |
| `GET` | `/api/attempts/:id/review` | Fetch mistake review with explanations & excerpts |
| `GET` | `/api/dashboard` | Fetch KPIs, Recharts series & milestones |
| `GET` | `/api/arena/state` | Fetch decks, daily status & personal bests |
| `POST` | `/api/arena/daily/submit` | Grade & lock daily challenge for today |
| `POST` | `/api/arena/game-attempts` | Save Speed, Survival, Topic Battle, or Flashcard run |

---

## Production Deployment (MongoDB Atlas + Render + Vercel)

1. **MongoDB Atlas:**
   - Create a free M0 cluster on MongoDB Atlas, create a database user, allow network access (`0.0.0.0/0` for Render), and copy the SRV connection string into `MONGODB_URI`.
2. **Backend on Render:**
   - Create a **Web Service** pointing to this repository.
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Set Environment Variables: `NODE_ENV=production`, `MONGODB_URI`, `GEMINI_API_KEY`, `JWT_SECRET`, `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`.
3. **Frontend on Vercel (or unified Render full-stack):**
   - Because `server.ts` serves both `/api/*` and the Vite production `dist/` bundle, deploying on Render serves the entire full-stack application at a single HTTPS origin with zero cross-origin cookie friction. If hosting the static `dist/` frontend separately on Vercel, proxy `/api/*` via `vercel.json` rewrites to your Render backend URL and set `CORS_ORIGIN` on Render.
