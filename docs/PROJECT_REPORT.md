# SMART QUIZ GENERATOR
## Turn Your Notes Into Knowledge. Learn Through Play.

---

### Academic Project Report

- **Student Name:** `[Student Name]`
- **Roll Number:** `[Roll Number]`
- **Department:** `[Department Name]`
- **College / University:** `[Institution Name]`
- **Submission Date:** `[Submission Date]`

---

## Abstract

**Smart Quiz Generator** is a full-stack AI-powered educational assessment and active-recall gaming web application designed to help students and peer tutors convert raw study notes into reliable practice quizzes. Built with React, TypeScript, Tailwind CSS, Express.js, MongoDB Atlas (Mongoose), and the Google Gemini API (`@google/genai`), the platform addresses the limitations of passive rereading and ungrounded AI trivia generators. Submitted notes undergo strict server-side input validation before a two-stage Gemini structured JSON pipeline generates and audits four-option multiple-choice questions anchored to verbatim excerpts from the source notes. Answer keys remain protected on the server until submission, when scores, performance breakdowns, and mistake-level explanations are calculated and persisted. In addition, a dedicated **Quiz Arena** offers five interactive learning games—Speed Challenge, Daily Quiz, Survival Quiz, Topic Battle, and Flashcard Challenge—to reinforce long-term retention.

---

## 1. Introduction

Active recall and immediate corrective feedback are among the highest-yield techniques in cognitive science for long-term retention. However, drafting custom practice tests from lecture slides or textbook chapters is time-consuming, and generic online question banks rarely match an instructor's specific curriculum. Smart Quiz Generator automates this conversion responsibly: students paste their own study notes, specify difficulty and length, verify generated questions in a clean preview, attempt assessments under server-enforced integrity, and practice with five engaging game modes.

## 2. Problem Statement

Students preparing for university examinations face three recurring challenges:
1. **Passive Study Habits:** Rereading highlighted notes creates an illusion of competence without testing recall.
2. **Ungrounded AI Output:** Unconstrained LLM prompts frequently invent external facts or generate ambiguous multiple-choice options that confuse learners.
3. **Fragmented Tooling:** Existing form tools do not connect wrong answers back to source study notes, track historical accuracy charts, or provide game-based drills.

## 3. Objectives

- Build an intuitive, responsive educational SaaS interface accessible to first-time users.
- Connect the official Google Gemini API securely on the backend to generate structured JSON quizzes strictly from supplied notes.
- Enforce multi-layer validation (input checks, JSON schema constraints, programmatic grounding/uniqueness checks, and secondary AI auditing).
- Persist users, quizzes, questions, attempts, answers, game sessions, daily challenges, and milestones in MongoDB Atlas using Mongoose schemas.
- Implement five genuinely playable educational games in the Quiz Arena.
- Verify the complete system using automated unit tests and headless browser testing.

## 4. Existing and Proposed Systems

| Aspect | Existing Systems | Proposed System (Smart Quiz Generator) |
| :--- | :--- | :--- |
| Question Source | Manual entry or generic public banks | Generated directly from student's pasted notes |
| Fact Grounding | None or unverified LLM prose | Structured JSON + source excerpt + 2-pass audit |
| Answer Security | Often exposed in client state | Stripped before submission; graded on server |
| Mistake Feedback | Score only or generic key | Simple explanation + exact note excerpt |
| Engagement | Static multiple-choice lists | 5 playable Quiz Arena games + Recharts tracking |

## 5. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts.
- **Backend:** Node.js, Express.js REST API, `bcryptjs`, `cors`, HMAC-SHA256 session authentication.
- **Database:** MongoDB Atlas with Mongoose ODM (plus local file persistence adapter when `MONGODB_URI` is unset in local preview).
- **AI Integration:** Official `@google/genai` SDK (`gemini-4-hydrogen` with `gemini-3.1-flash-lite` transient-demand fallback).
- **Testing:** `node:test` + `tsx` for pure unit tests; Playwright headless Chromium for end-to-end verification.

## 6. System Architecture Diagram

```
+-------------------------------------------------------------------+
|                        CLIENT (React + Vite)                      |
|  Landing | Auth | Dashboard (Recharts) | Create Quiz | Take Quiz  |
|  Results | Question Review | Quiz Arena (5 Playable Games)        |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON + HttpOnly Cookie
                                  v
+-------------------------------------------------------------------+
|                   BACKEND SERVER (Express.js)                     |
|  Auth Middleware (server/auth.ts)                                 |
|  Input Validator & Scoring Engine (shared/quizValidation.ts)      |
|  REST API Router (server/routes.ts)                               |
+----------------+--------------------------------+-----------------+
                 |                                |
                 v                                v
+--------------------------------+  +-------------------------------+
|  GEMINI AI SERVICE             |  |  DATA LAYER (server/db.ts)    |
|  server/gemini.ts              |  |  Mongoose Models & Indexes    |
|  1. Structured JSON Generation |  |  - Users, Quizzes, Questions  |
|  2. Secondary Grounding Audit  |  |  - Attempts, Answers          |
+--------------------------------+  |  - GameAttempts, Daily, Badges|
                                    +---------------+---------------+
                                                    |
                                                    v
                                    +-------------------------------+
                                    |  MongoDB Atlas Cloud Cluster  |
                                    +-------------------------------+
```

## 7. Database Design

Defined in `server/models.ts`:
- **User (`users`):** `_id`, `name`, `email` (unique index), `password_hash`, `role`, `study_goal`, `created_at`.
- **Quiz (`quizzes`):** `_id`, `owner_id` (indexed), `topic`, `source_text`, `difficulty`, `question_count`, `created_at`.
- **Question (`questions`):** `_id`, `quiz_id` (indexed), `order`, `stem`, `options` (length 4 validated), `correct_index` (0–3), `explanation`, `source_excerpt`.
- **Attempt (`attempts`):** `_id`, `quiz_id`, `owner_id` (indexed), `topic`, `difficulty`, `total_questions`, `correct_count`, `incorrect_count`, `unanswered_count`, `score`, `percentage`, `performance_summary`, `time_taken`, `submission_token` (unique index preventing duplicates), `submitted_at`.
- **Answer (`answers`):** `_id`, `attempt_id` (indexed), `question_id`, `selected_index`, `is_correct`.
- **GameAttempt (`game_attempts`):** `_id`, `owner_id`, `game_type`, `topic`, `score`, `max_score`, `accuracy`, `details`, `played_at`.
- **DailyChallenge (`daily_challenges`):** `_id`, `owner_id`, `challenge_date`, unique compound index `(owner_id, challenge_date)`.
- **Achievement (`achievements`):** `_id`, `owner_id`, `code`, unique compound index `(owner_id, code)`.

## 8. Module Descriptions

1. **Validation & Scoring Module (`shared/quizValidation.ts`):** Pure TypeScript functions shared across frontend and backend for topic/note validation, duplicate stem detection, note-keyword grounding checks, excerpt extraction, and attempt scoring.
2. **Game Rules Module (`shared/gameRules.ts`):** Pure deterministic state transitions for Speed Challenge streak scoring, Daily Challenge UTC date keys, Survival Quiz 3-life transitions, and Flashcard mastery calculation.
3. **Authentication Module (`server/auth.ts`):** Password verification with `bcryptjs`, signed HMAC session tokens, `HttpOnly` cookie configuration, and CSRF header/origin checks.
4. **AI Quiz Pipeline (`server/gemini.ts`):** Structured JSON quiz generation via `@google/genai`, insufficient-content detection, secondary grounding audit, and exponential backoff retry.
5. **Quiz Arena (`src/components/QuizArenaView.tsx`, `src/components/arena/GamePlayViews.tsx`):** Interactive game shells for all 5 games saving genuine outcomes via `/api/arena/*`.

## 9. Implementation & AI Integration

The backend connects to Gemini using `new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })` inside `server/gemini.ts`. No API keys exist in client bundles. Generation uses `responseMimeType: "application/json"` with a strict `responseSchema` requiring `insufficient_content`, `topic`, and an array of questions containing `stem`, `options`, `correct_index`, `explanation`, and `source_excerpt`. Programmatic checks reject questions with duplicate stems, duplicate options, invalid indices, or zero keyword overlap with the notes. A secondary Gemini audit then reviews candidate questions for ambiguity before returning them to the preview screen.

## 10. Testing & Verification Results

### 10.1 Automated Unit Tests (`shared/quizValidation.test.ts`)
Executed via `npx --yes tsx --test shared/quizValidation.test.ts`: **5/5 passed (0 failed)**.

### 10.2 Six Mandatory End-to-End Test Cases

| Test ID | Scenario | Expected Result | Observed Evidence | Status |
| :--- | :--- | :--- | :--- | :--- |
| TEST 1 | Submit empty / whitespace notes | Rejected with validation error | Alert shown: *"Study notes cannot be empty or whitespace only."* (`empty_notes_rejection.png`) | **Passed** |
| TEST 2 | Submit valid BST course notes | Quiz generated via Gemini API | 5 BST questions generated & previewed (`create_quiz.png`) | **Passed** |
| TEST 3 | Validate generated questions | 4 unique options, 1 correct answer, explanation & excerpt | All 5 previewed questions had 4 distinct options, verified indices & verbatim excerpts | **Passed** |
| TEST 4 | Submit quiz answers | Attempt & answers saved; duplicate submissions blocked | Attempt persisted in storage (`POST /api/quizzes/:id/attempts` -> 201) | **Passed** |
| TEST 5 | Open results & review | Server score, percentage, explanations & note excerpts | Results (`results.png`: `3/5 · 60%`) & Review showed explanations and note excerpts | **Passed** |
| TEST 6 | Open deployed public URL on another device | Login and retrieve saved data across devices | Local build & reload persistence verified; external Vercel/Render + MongoDB Atlas URL requires external cloud deployment credentials | **Pending External Deploy** |

## 11. Deployment

Deployment templates and instructions for **MongoDB Atlas**, **Render** (Backend Express API), and **Vercel** (Frontend SPA / Full-Stack) are documented in `README.md` with `.env.example` placeholder variables.

## 12. Screenshots

Generated verification captures stored in `.aistudio/artifacts/computer_use/`:
- `empty_notes_rejection.png` — Create Quiz validation rejection of empty notes.
- `create_quiz.png` — Create Quiz AI generation preview with 5 grounded BST questions.
- `results.png` — Results breakdown screen showing score, accuracy, and review actions.

## 13. Results and Discussion

All core user workflows—landing introduction, registration/login, dashboard analytics via Recharts, empty-note rejection, real Gemini quiz generation, secure quiz taking, server-side scoring, mistake review with note excerpts, and all five Quiz Arena games—were executed in headless Chromium with zero console errors and zero horizontal overflow on both desktop (`1440x900`) and mobile (`390x844`).

## 14. Limitations

- External cloud deployment (Vercel/Render/MongoDB Atlas) requires user-owned cloud account credentials; local verification used the local persistent storage adapter when `MONGODB_URI` was unset.
- Source input currently accepts pasted text rather than binary PDF uploads.

## 15. Future Scope

- PDF/DOCX ingestion and OCR note scanning.
- Spaced-repetition scheduling for Flashcard Challenge.
- Peer-tutor shared quiz links and classroom cohorts.

## 16. Conclusion

Smart Quiz Generator demonstrates a complete, secure, and engaging full-stack educational application that turns passive study notes into verified assessments and interactive gameplay.

## 17. References

1. Google Gemini API Documentation (`@google/genai` TypeScript SDK).
2. MongoDB Atlas & Mongoose ODM Documentation.
3. React 19, Vite, and Tailwind CSS v4 Documentation.
4. Recharts Official Documentation.
