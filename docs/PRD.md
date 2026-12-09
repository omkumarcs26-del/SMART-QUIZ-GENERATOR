# Smart Quiz Generator — Product Requirements Document (PRD)

**Tagline:** *Turn Your Notes Into Knowledge. Learn Through Play.*

---

## 1. Project Overview

**Smart Quiz Generator** is a full-stack AI-powered educational assessment and active-recall gaming platform built with React, TypeScript, Express.js, MongoDB Atlas (Mongoose), and the Google Gemini API (`@google/genai`). It enables students and peer tutors to paste lecture notes or textbook summaries, automatically generate strictly note-grounded multiple-choice quizzes, attempt assessments with server-side grading, review mistakes with plain-language explanations and source note excerpts, and reinforce retention across five playable Quiz Arena games.

## 2. Problem Statement

Students frequently rely on passive rereading of notes or generic online question banks that do not match their actual syllabus or lecture terminology. Existing quiz tools suffer from three major limitations:
1. **Manual Overhead:** Writing practice questions by hand from course notes is slow.
2. **AI Hallucinations:** Naive prompt-based quiz generators invent outside facts or produce ambiguous distractors unrelated to the student's notes.
3. **Lack of Feedback & Engagement:** Static forms rarely link wrong answers back to the exact source note excerpt or provide varied game-based practice modes.

## 3. Objectives

- Convert raw student notes into structured, four-option multiple-choice quizzes grounded strictly in supplied text.
- Enforce strict server-side input validation (rejecting empty, whitespace-only, insufficient, or oversized notes).
- Apply a two-step validation pipeline (programmatic schema/grounding checks + secondary AI verification) to minimize hallucinations and duplicate questions.
- Protect answer keys on the backend until quiz submission and compute all scores securely on the server.
- Provide mistake-focused Question Review paired with simple explanations and verbatim excerpts from the student's notes.
- Deliver five genuinely playable educational games in a dedicated Quiz Arena backed by persistent database storage.

## 4. Target Users

- **College & University Students:** Preparing for midterms, finals, technical interviews, and lab quizzes using personal notes.
- **Peer Tutors & Study Group Leads:** Rapidly generating structured practice sets from shared lecture outlines.
- **Self-Learners:** Reinforcing factual recall across technical and academic subjects through flashcards and timed drills.

## 5. Functional Requirements

### 5.1 Authentication & User Accounts
- Register with name, email, password, role (`student` / `tutor`), and study focus.
- Sign in with verified `bcryptjs` password hashes and HMAC-signed `HttpOnly` session cookies / Bearer tokens.
- Support a seeded evaluation student profile (`student@smartquiz.edu`) with pre-built study decks.

### 5.2 Student Dashboard
- Real-time database KPIs: Total Quizzes Created, Total Attempts, Average Score, Best Score, and Learning Progress.
- Interactive Recharts Learning Activity chart plotting historical attempt accuracy by date.
- Recent Quizzes list (Start / Retry), Recent Attempts list (Results / Review), Earned Milestones, and quick links to Create Quiz and Quiz Arena.

### 5.3 Create Quiz
- Inputs: Study Topic, Study Notes textarea, Question Count (`5`, `10`, or `15`), Difficulty (`Easy`, `Medium`, `Hard`).
- Reject empty notes, whitespace-only notes, missing topics, brief inputs (< 40 chars / < 8 words), and oversized inputs (> 25,000 chars).
- Preview generated questions with source note excerpts before saving (`Save Quiz` or `Start Quiz`).

### 5.4 Take Quiz, Results & Question Review
- One question at a time with 4 selectable options (`A`–`D`), Previous/Next navigation, question index switcher, optional elapsed timer, submit confirmation dialog, and duplicate submission token lock.
- Results screen displaying total, correct, incorrect, unanswered counts, percentage, time taken, and summary tier.
- Question Review screen with `All Questions` and `Mistakes & Unanswered` filters, showing selected answer, correct answer, status, simple explanation, and source note excerpt.

### 5.5 Quiz Arena (Five Playable Games)
1. **Speed Challenge:** 60-second countdown timer, rapid MCQs, streak multiplier, saved score.
2. **Daily Quiz:** Deterministic 5-question daily challenge locked to one completion per calendar day (`YYYY-MM-DD`).
3. **Survival Quiz:** Three crystal shield lives; ends when all deck questions are cleared or 3 mistakes occur.
4. **Topic Battle:** Topic selector over saved decks, round scoring, personal best tracking per topic.
5. **Flashcard Challenge:** Prompt reveal, verified explanation, self-assessment (`Got It — Mastered` vs `Needs Review`), mastery percentage saved.

## 6. Non-Functional Requirements

- **Security:** API keys and secrets remain strictly server-side (`process.env.GEMINI_API_KEY`); passwords hashed with `bcryptjs`; ownership checked on every quiz/attempt route; CORS origin allowlisting supported.
- **Reliability:** Graceful retry/backoff on transient AI 503 errors; honest error messages when AI is unavailable; zero fabricated mock AI responses.
- **Responsiveness:** Fully usable on desktop (`1440x900`), tablet, and mobile (`390x844`) viewports with accessible controls and keyboard navigation.

## 7. Technical Architecture

- **Client:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts.
- **Server:** Node.js, Express.js REST API (`server.ts`, `server/routes.ts`, `server/auth.ts`).
- **AI Engine:** `@google/genai` SDK (`gemini-4-hydrogen` primary, `gemini-3.1-flash-lite` fallback) with `responseSchema` structured JSON output and secondary audit pass (`server/gemini.ts`).
- **Database:** MongoDB Atlas via Mongoose (`server/models.ts`) with persistent local JSON file adapter (`data/smart-quiz-db.json`) when `MONGODB_URI` is unconfigured in local preview (`server/db.ts`).

## 8. Database Requirements

Collections & Indexes:
- `users` (`email` unique index)
- `quizzes` (`owner_id`, `created_at` compound index)
- `questions` (`quiz_id`, `order` compound index)
- `attempts` (`owner_id`, `submitted_at` index; `submission_token` unique index)
- `answers` (`attempt_id` index)
- `game_attempts` (`owner_id`, `game_type`, `played_at` index)
- `daily_challenges` (`owner_id` + `challenge_date` compound unique index)
- `achievements` (`owner_id` + `code` compound unique index)

## 9. AI Integration

- Structured JSON generation constrained by `Type.OBJECT` / `Type.ARRAY` `responseSchema`.
- Explicit `insufficient_content` boolean flag so Gemini refuses to pad sparse notes with invented trivia.
- Programmatic validation (`shared/quizValidation.ts`) checks 4 unique options, valid `correct_index` (0..3), unique stems, explanation presence, and keyword overlap with supplied notes.
- Secondary Gemini audit verifies factual support and option unambiguity.

## 10. Security Requirements

- `GEMINI_API_KEY`, `MONGODB_URI`, and `JWT_SECRET` read strictly from server environment variables.
- Answer keys (`correct_index`, `explanation`) stripped from `GET /api/quizzes/:id` before submission.
- Duplicate attempt prevention via unique `submission_token`.
- CSRF origin / custom header (`X-Requested-With: SmartQuizApp`) enforcement on cookie-authenticated mutations.

## 11. User Workflows

1. **Quiz Creation Flow:** Sign In -> Create Quiz -> Paste Topic & Notes -> Validate -> Gemini Generate & Audit -> Preview -> Save / Start -> Take Quiz -> Submit -> Results -> Question Review.
2. **Arena Practice Flow:** Quiz Arena -> Select Game Mode -> Play Interactive Round -> Save Result -> View Updated History & Personal Bests.

## 12. Acceptance Criteria

- Empty/whitespace notes rejected with clear validation error (`400 Bad Request`).
- Valid notes produce grounded 4-option MCQs via Gemini API.
- Scores calculated exclusively on backend and persisted across browser reloads.
- All five Quiz Arena games playable end-to-end with saved scores.

## 13. Limitations

- Question quality depends on clarity and factual density of pasted study notes (currently plain text; PDF/OCR parsing is not yet included).
- Cross-device persistence requires configuring `MONGODB_URI` (MongoDB Atlas) in production; local preview without `MONGODB_URI` persists to the server's local filesystem (`data/smart-quiz-db.json`).
- Public deployment on external hosts (Vercel/Render) requires setting environment variables on those platforms.

## 14. Future Scope

- PDF, DOCX, and lecture slide OCR upload extraction.
- Spaced-repetition (SM-2) scheduling for Flashcard Challenge.
- Peer-tutor classroom sharing links and collaborative study rooms.
- Multi-language note translation and audio read-aloud accessibility.
