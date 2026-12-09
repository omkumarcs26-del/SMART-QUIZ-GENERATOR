# Viva Preparation — Smart Quiz Generator

Clear, direct answers for oral defense and technical review:

1. **What is Smart Quiz Generator?**
   Smart Quiz Generator is a full-stack AI educational platform where students paste their study notes to generate verified multiple-choice quizzes, review mistakes with simple explanations, track learning progress, and play five educational games in the Quiz Arena.

2. **What problem does it solve?**
   Passive rereading of notes is ineffective for exam retention, while generic AI prompts often hallucinate outside facts. Smart Quiz Generator turns a student's exact course notes into grounded practice questions and connects mistakes back to the original text.

3. **How does Gemini generate questions?**
   The backend sends the student's topic, difficulty, question count, and notes to Gemini (`gemini-4-hydrogen` with `gemini-3.1-flash-lite` fallback) using `@google/genai` structured JSON output (`responseSchema`). A second validation pass audits the generated questions for note-grounding, uniqueness, and clarity.

4. **How is Gemini connected to the backend?**
   `@google/genai` is imported and initialized exclusively inside `server/gemini.ts` using `process.env.GEMINI_API_KEY`. The React frontend calls `/api/quizzes/generate` over REST, so the API key is never exposed to the browser.

5. **What is MongoDB Atlas?**
   MongoDB Atlas is a managed cloud NoSQL document database service. In production, the Express backend connects to MongoDB Atlas via Mongoose (`MONGODB_URI`) to store users, quizzes, questions, attempts, answers, game sessions, daily challenges, and achievements.

6. **How are quizzes stored?**
   Each quiz document (`quizzes` collection) stores the owner ID, topic, source notes, difficulty, and creation date. Its questions (`questions` collection) reference `quiz_id` with ordered stems, four options, `correct_index`, explanation, and `source_excerpt`.

7. **How is score calculated?**
   When the student submits a quiz, the frontend sends only `{ question_id, selected_index }` pairs and a unique `submission_token` to `POST /api/quizzes/:id/attempts`. The server loads the hidden `correct_index` values, computes correct, incorrect, unanswered, and percentage scores (`shared/quizValidation.ts`), and saves the attempt.

8. **How are mistakes explained?**
   After submission, `GET /api/attempts/:id/review` returns each question alongside the student's selected option, the correct option, a plain-language explanation generated with the question, and the matching excerpt from the original study notes.

9. **How is user data protected?**
   Passwords are hashed with `bcryptjs`. Sessions use HMAC-SHA256 signed tokens in `HttpOnly` cookies (with CSRF origin/header verification). Every quiz, attempt, and review route verifies `req.user.id === record.owner_id`, and `correct_index` is stripped from `GET /api/quizzes/:id` before submission.

10. **How does the application work on another device?**
    When deployed with MongoDB Atlas (`MONGODB_URI`) and a public Render/Vercel URL, logging into the same email and password from any phone or laptop authenticates the user and loads their saved quizzes, attempts, and Arena scores from the cloud database.

11. **What happens if the Gemini API fails?**
    The backend retries transient 503 high-demand errors and falls back to `gemini-3.1-flash-lite`. If the AI service remains unavailable or the API key is missing, the server returns an honest HTTP 503 error message to the UI rather than pretending fake/mock output is AI output.

12. **What are the future improvements?**
    Adding PDF/image OCR upload for handwritten or slide notes, spaced-repetition scheduling in Flashcard Challenge, and peer-tutor classroom quiz sharing links.
