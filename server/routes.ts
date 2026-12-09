import express, { type Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from './db';
import {
  clearSessionCookie,
  requireAuth,
  resolveSessionUser,
  setSessionCookie,
  signSessionToken,
  type AuthenticatedRequest,
} from './auth';
import { AiServiceError, generateValidatedQuizFromNotes } from './gemini';
import { DEMO_STUDENT_EMAIL } from './seedData';
import {
  scoreQuizAttempt,
  validateGeneratedQuestions,
  validateQuizGenerationInput,
} from '../shared/quizValidation';
import { getTodayDateKey } from '../shared/gameRules';
import type {
  AttemptAnswerInput,
  AttemptReviewResponse,
  Difficulty,
  GameType,
  QuestionCount,
  QuizDetailResponse,
} from '../shared/types';

export const apiRouter = express.Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    storage: db.getMode(),
    aiConfigured: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
    timestamp: new Date().toISOString(),
  });
});

// ================= AUTHENTICATION =================

apiRouter.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, studyGoal } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password_hash: passwordHash,
      role: role === 'tutor' ? 'tutor' : 'student',
      study_goal: typeof studyGoal === 'string' ? studyGoal : undefined,
    });

    const token = signSessionToken(user);
    setSessionCookie(req, res, token);
    res.status(201).json({ user, token });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed.';
    res.status(500).json({ error: message });
  }
});

apiRouter.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const stored = await db.findUserByEmail(email);
    if (!stored) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, stored.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = {
      id: stored.id,
      name: stored.name,
      email: stored.email,
      role: stored.role,
      studyGoal: stored.study_goal,
      createdAt: stored.created_at,
    };
    const token = signSessionToken(user);
    setSessionCookie(req, res, token);
    res.json({ user, token });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed.';
    res.status(500).json({ error: message });
  }
});

apiRouter.post('/auth/demo', async (req, res) => {
  try {
    await db.ensureDemoSeed();
    const stored = await db.findUserByEmail(DEMO_STUDENT_EMAIL);
    if (!stored) {
      res.status(500).json({ error: 'Demo student account unavailable.' });
      return;
    }
    const user = {
      id: stored.id,
      name: stored.name,
      email: stored.email,
      role: stored.role,
      studyGoal: stored.study_goal,
      createdAt: stored.created_at,
    };
    const token = signSessionToken(user);
    setSessionCookie(req, res, token);
    res.json({ user, token });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Demo login failed.';
    res.status(500).json({ error: message });
  }
});

apiRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

apiRouter.get('/auth/session', async (req, res) => {
  const user = await resolveSessionUser(req);
  res.json({ authenticated: Boolean(user), user });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

apiRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { name, studyGoal } = req.body ?? {};
  const updated = await db.updateUserProfile(req.user!.id, {
    name: typeof name === 'string' ? name : undefined,
    studyGoal: typeof studyGoal === 'string' ? studyGoal : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ user: updated });
});

// ================= QUIZ GENERATION & MANAGEMENT =================

apiRouter.post(
  '/quizzes/generate',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { topic, sourceText, questionCount, difficulty } = req.body ?? {};
      const inputCheck = validateQuizGenerationInput({
        topic,
        sourceText,
        questionCount,
        difficulty,
      });

      if (!inputCheck.valid || !inputCheck.sanitizedTopic || !inputCheck.sanitizedNotes) {
        res.status(400).json({
          error: inputCheck.error || 'Invalid quiz generation input.',
          code: 'VALIDATION_ERROR',
        });
        return;
      }

      const generated = await generateValidatedQuizFromNotes({
        topic: inputCheck.sanitizedTopic,
        sourceText: inputCheck.sanitizedNotes,
        questionCount: Number(questionCount) as QuestionCount,
        difficulty: difficulty as Difficulty,
      });

      res.json({
        topic: generated.topic,
        difficulty: difficulty as Difficulty,
        source_text: inputCheck.sanitizedNotes,
        questions: generated.questions,
        noteNotice: generated.noteNotice ?? null,
      });
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      const message = err instanceof Error ? err.message : 'Quiz generation failed.';
      res.status(500).json({ error: message, code: 'SERVER_ERROR' });
    }
  }
);

apiRouter.post('/quizzes', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { topic, sourceText, difficulty, questions } = req.body ?? {};
    const countCandidate = Array.isArray(questions) ? questions.length : 5;
    const normalizedCount: QuestionCount =
      countCandidate >= 15 ? 15 : countCandidate >= 10 ? 10 : 5;

    const inputCheck = validateQuizGenerationInput({
      topic,
      sourceText,
      questionCount: normalizedCount,
      difficulty,
    });

    if (!inputCheck.valid || !inputCheck.sanitizedTopic || !inputCheck.sanitizedNotes) {
      res.status(400).json({ error: inputCheck.error || 'Invalid quiz payload.' });
      return;
    }

    const qValidation = validateGeneratedQuestions(questions, inputCheck.sanitizedNotes);
    if (qValidation.validQuestions.length === 0) {
      res.status(400).json({
        error: 'Cannot save quiz: no valid grounded questions provided.',
        details: qValidation.rejectedReasons,
      });
      return;
    }

    const created = await db.createQuizWithQuestions({
      owner_id: req.user!.id,
      topic: inputCheck.sanitizedTopic,
      source_text: inputCheck.sanitizedNotes,
      difficulty: difficulty as Difficulty,
      questions: qValidation.validQuestions,
    });

    await db.unlockAchievement(
      req.user!.id,
      'quiz_creator',
      'Note Architect',
      'Saved your first custom note-grounded quiz.'
    );

    res.status(201).json({
      quiz: created.quiz,
      questionCount: created.questions.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save quiz.';
    res.status(500).json({ error: message });
  }
});

apiRouter.get('/quizzes', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const quizzes = await db.listQuizzesByOwner(req.user!.id);
  res.json({ quizzes });
});

apiRouter.get('/quizzes/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const quizId = String(req.params.id);
  const full = await db.getQuizWithQuestions(quizId, req.user!.id);
  if (!full) {
    res.status(404).json({ error: 'Quiz not found or access denied.' });
    return;
  }

  // Strictly omit correct_index and explanation before submission
  const payload: QuizDetailResponse = {
    quiz: {
      id: full.quiz.id,
      owner_id: full.quiz.owner_id,
      topic: full.quiz.topic,
      difficulty: full.quiz.difficulty,
      question_count: full.quiz.question_count,
      created_at: full.quiz.created_at,
      source_preview:
        full.quiz.source_text.length > 220
          ? `${full.quiz.source_text.slice(0, 217)}...`
          : full.quiz.source_text,
    },
    questions: full.questions.map((q) => ({
      id: q.id,
      quiz_id: q.quiz_id,
      order: q.order,
      stem: q.stem,
      options: q.options,
    })),
  };

  res.json(payload);
});

apiRouter.delete('/quizzes/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const deleted = await db.deleteQuiz(String(req.params.id), req.user!.id);
  if (!deleted) {
    res.status(404).json({ error: 'Quiz not found or access denied.' });
    return;
  }
  res.json({ ok: true });
});

// ================= ATTEMPTS, RESULTS & REVIEW =================

apiRouter.post(
  '/quizzes/:id/attempts',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const quizId = String(req.params.id);
      const { answers, time_taken, submission_token } = req.body ?? {};

      const full = await db.getQuizWithQuestions(quizId, req.user!.id);
      if (!full) {
        res.status(404).json({ error: 'Quiz not found or access denied.' });
        return;
      }

      if (!Array.isArray(answers)) {
        res.status(400).json({ error: 'Submitted answers must be an array.' });
        return;
      }

      const token =
        typeof submission_token === 'string' && submission_token.trim().length >= 8
          ? submission_token.trim()
          : crypto.randomBytes(12).toString('hex');

      // Duplicate submission protection
      const duplicate = await db.findAttemptBySubmissionToken(token, req.user!.id);
      if (duplicate) {
        res.status(200).json({
          attempt: duplicate,
          duplicatePrevented: true,
        });
        return;
      }

      const parsedTime =
        typeof time_taken === 'number' && Number.isFinite(time_taken) && time_taken >= 0
          ? Math.round(time_taken)
          : null;

      const scored = scoreQuizAttempt(
        full.questions,
        answers as AttemptAnswerInput[],
        full.quiz.source_text
      );

      const savedAttempt = await db.saveAttempt({
        quiz_id: full.quiz.id,
        owner_id: req.user!.id,
        topic: full.quiz.topic,
        difficulty: full.quiz.difficulty,
        total_questions: scored.totalQuestions,
        correct_count: scored.correctCount,
        incorrect_count: scored.incorrectCount,
        unanswered_count: scored.unansweredCount,
        score: scored.score,
        percentage: scored.percentage,
        performance_summary: scored.performanceSummary,
        time_taken: parsedTime,
        submission_token: token,
        answers: scored.normalizedAnswers,
      });

      await db.unlockAchievement(
        req.user!.id,
        'first_quiz',
        'First Quiz Mastered',
        'Completed your first AI-grounded practice quiz.'
      );
      if (scored.percentage === 100) {
        await db.unlockAchievement(
          req.user!.id,
          'perfect_score',
          'Precision Scholar',
          'Achieved 100% accuracy on a practice quiz.'
        );
      }

      res.status(201).json({ attempt: savedAttempt });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to submit quiz attempt.';
      res.status(500).json({ error: message });
    }
  }
);

apiRouter.get(
  '/attempts/:id/results',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const summary = await db.getAttemptResults(String(req.params.id), req.user!.id);
    if (!summary) {
      res.status(404).json({ error: 'Attempt results not found or access denied.' });
      return;
    }
    res.json({ summary });
  }
);

apiRouter.get(
  '/attempts/:id/review',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const summary = await db.getAttemptResults(String(req.params.id), req.user!.id);
    if (!summary) {
      res.status(404).json({ error: 'Attempt review not found or access denied.' });
      return;
    }

    const full = await db.getQuizWithQuestions(summary.quiz_id, req.user!.id);
    if (!full) {
      res.status(404).json({ error: 'Associated quiz no longer exists.' });
      return;
    }

    const storedAnswers = await db.getAttemptAnswers(summary.attempt_id);
    const scored = scoreQuizAttempt(
      full.questions,
      storedAnswers.map((a) => ({
        question_id: a.question_id,
        selected_index: a.selected_index,
      })),
      full.quiz.source_text
    );

    const payload: AttemptReviewResponse = {
      summary,
      source_text: full.quiz.source_text,
      items: scored.reviewItems,
    };

    res.json(payload);
  }
);

// ================= DASHBOARD =================

apiRouter.get('/dashboard', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const data = await db.getDashboardData(req.user!.id);
  res.json(data);
});

// ================= QUIZ ARENA & 5 GAMES =================

apiRouter.get('/arena/state', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { quizzesWithQuestions, gameAttempts, todayChallenge } = await db.getArenaData(
    req.user!.id
  );

  // Build sanitized question deck for interactive games (only include answer check via server or client game engine)
  // For Flashcards & Speed/Survival/Topic Battle, games score live per question and save final validated scores.
  const decks = quizzesWithQuestions.map(({ quiz, questions }) => ({
    quizId: quiz.id,
    topic: quiz.topic,
    difficulty: quiz.difficulty,
    questions: questions.map((q) => ({
      id: q.id,
      topic: quiz.topic,
      stem: q.stem,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation,
      source_excerpt: q.source_excerpt || '',
    })),
  }));

  const allQuestions = decks.flatMap((d) => d.questions);
  const dailyDate = getTodayDateKey();
  // Deterministically select up to 5 questions for today's Daily Quiz
  const dailyPool = [...allQuestions];
  const seedNum = Number(dailyDate.replace(/-/g, '')) || 20261208;
  dailyPool.sort((a, b) => {
    const ha = (a.id.charCodeAt(0) * seedNum) % 997;
    const hb = (b.id.charCodeAt(0) * seedNum) % 997;
    return ha - hb;
  });
  const dailyQuestions = dailyPool.slice(0, 5).map((q) => ({
    id: q.id,
    topic: q.topic,
    stem: q.stem,
    options: q.options,
  }));

  const personalBests: Record<string, number> = {};
  for (const ga of gameAttempts) {
    if (ga.game_type === 'topic_battle') {
      const current = personalBests[ga.topic] ?? 0;
      if (ga.score > current) personalBests[ga.topic] = ga.score;
    }
  }

  res.json({
    dailyDate,
    todayChallenge,
    dailyQuestions,
    decks,
    gameAttempts,
    personalBests,
  });
});

apiRouter.post(
  '/arena/daily/submit',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const dateKey = getTodayDateKey();
      const existing = await db.getTodayDailyChallenge(req.user!.id, dateKey);
      if (existing) {
        res.status(409).json({
          error: 'You have already completed today’s Daily Quiz. Come back tomorrow!',
          challenge: existing,
        });
        return;
      }

      const { answers } = req.body ?? {};
      if (!Array.isArray(answers) || answers.length === 0) {
        res.status(400).json({ error: 'Please answer the daily quiz questions before submitting.' });
        return;
      }

      const { quizzesWithQuestions } = await db.getArenaData(req.user!.id);
      const questionMap = new Map(
        quizzesWithQuestions.flatMap((d) => d.questions).map((q) => [q.id, q])
      );

      let correct = 0;
      const review: Array<{
        question_id: string;
        stem: string;
        selected_index: number | null;
        correct_index: number;
        is_correct: boolean;
        explanation: string;
      }> = [];

      for (const ans of answers as AttemptAnswerInput[]) {
        const q = questionMap.get(ans.question_id);
        if (!q) continue;
        const selected =
          typeof ans.selected_index === 'number' &&
          ans.selected_index >= 0 &&
          ans.selected_index <= 3
            ? ans.selected_index
            : null;
        const isCorrect = selected === q.correct_index;
        if (isCorrect) correct += 1;
        review.push({
          question_id: q.id,
          stem: q.stem,
          selected_index: selected,
          correct_index: q.correct_index,
          is_correct: isCorrect,
          explanation: q.explanation,
        });
      }

      const total = review.length || answers.length;
      const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

      const saved = await db.saveDailyChallenge({
        owner_id: req.user!.id,
        challenge_date: dateKey,
        score: correct,
        total_questions: total,
        percentage,
      });

      await db.saveGameAttempt({
        owner_id: req.user!.id,
        game_type: 'daily',
        topic: `Daily Challenge (${dateKey})`,
        score: correct * 100,
        max_score: total * 100,
        accuracy: percentage,
        details: { correct, total, date: dateKey },
      });

      await db.unlockAchievement(
        req.user!.id,
        'daily_challenger',
        'Daily Streak Starter',
        'Completed a Daily Quiz challenge in the Quiz Arena.'
      );

      res.status(201).json({ challenge: saved, review });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save Daily Quiz.';
      res.status(500).json({ error: message });
    }
  }
);

apiRouter.post(
  '/arena/game-attempts',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { game_type, topic, score, max_score, accuracy, details } = req.body ?? {};
      const allowedGames: GameType[] = [
        'speed',
        'daily',
        'survival',
        'topic_battle',
        'flashcard',
      ];
      if (!allowedGames.includes(game_type)) {
        res.status(400).json({ error: 'Invalid game type.' });
        return;
      }
      if (typeof topic !== 'string' || !topic.trim()) {
        res.status(400).json({ error: 'Topic is required.' });
        return;
      }

      const cleanScore = Math.max(0, Math.round(Number(score) || 0));
      const cleanMax = Math.max(1, Math.round(Number(max_score) || 100));
      const cleanAccuracy = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));

      const saved = await db.saveGameAttempt({
        owner_id: req.user!.id,
        game_type,
        topic: topic.trim(),
        score: cleanScore,
        max_score: cleanMax,
        accuracy: cleanAccuracy,
        details: typeof details === 'object' && details !== null ? details : {},
      });

      await db.unlockAchievement(
        req.user!.id,
        'arena_player',
        'Arena Challenger',
        'Completed an interactive educational game in the Quiz Arena.'
      );

      res.status(201).json({ gameAttempt: saved });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save game attempt.';
      res.status(500).json({ error: message });
    }
  }
);
