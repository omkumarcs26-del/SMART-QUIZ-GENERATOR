import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
  AchievementModel,
  AnswerModel,
  AttemptModel,
  DailyChallengeModel,
  GameAttemptModel,
  QuestionModel,
  QuizModel,
  UserModel,
} from './models';
import {
  DEMO_STUDENT_EMAIL,
  DEMO_STUDENT_NAME,
  SEED_QUIZZES,
} from './seedData';
import type {
  AchievementRecord,
  AttemptResultSummary,
  DashboardResponse,
  Difficulty,
  GameAttemptRecord,
  GameType,
  QuizQuestion,
  QuizRecord,
  UserProfile,
} from '../shared/types';
import { getTodayDateKey } from '../shared/gameRules';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'student' | 'tutor';
  study_goal: string;
  created_at: string;
}

interface StoredAttempt extends AttemptResultSummary {
  owner_id: string;
  submission_token: string;
}

interface StoredAnswer {
  id: string;
  attempt_id: string;
  question_id: string;
  selected_index: number | null;
  is_correct: boolean;
}

interface StoredDailyChallenge {
  id: string;
  owner_id: string;
  challenge_date: string;
  score: number;
  total_questions: number;
  percentage: number;
  completed_at: string;
}

interface StoredAchievement extends AchievementRecord {
  owner_id: string;
}

interface LocalDbSchema {
  users: StoredUser[];
  quizzes: QuizRecord[];
  questions: QuizQuestion[];
  attempts: StoredAttempt[];
  answers: StoredAnswer[];
  gameAttempts: GameAttemptRecord[];
  dailyChallenges: StoredDailyChallenge[];
  achievements: StoredAchievement[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'smart-quiz-db.json');

function newId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function emptyDb(): LocalDbSchema {
  return {
    users: [],
    quizzes: [],
    questions: [],
    attempts: [],
    answers: [],
    gameAttempts: [],
    dailyChallenges: [],
    achievements: [],
  };
}

class DatabaseService {
  private mode: 'mongodb' | 'local-file' = 'local-file';
  private initialized = false;
  private localDb: LocalDbSchema = emptyDb();

  async init(): Promise<void> {
    if (this.initialized) return;

    const mongoUri = process.env.MONGODB_URI?.trim();
    if (mongoUri) {
      try {
        await mongoose.connect(mongoUri, {
          serverSelectionTimeoutMS: 6000,
        });
        this.mode = 'mongodb';
        this.initialized = true;
        await this.ensureDemoSeed();
        return;
      } catch (err) {
        console.error('MongoDB connection failed, falling back to local file store:', err);
      }
    }

    this.mode = 'local-file';
    this.loadLocalDb();
    this.initialized = true;
    await this.ensureDemoSeed();
  }

  getMode(): 'mongodb' | 'local-file' {
    return this.mode;
  }

  private loadLocalDb(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
        this.localDb = {
          users: parsed.users ?? [],
          quizzes: parsed.quizzes ?? [],
          questions: parsed.questions ?? [],
          attempts: parsed.attempts ?? [],
          answers: parsed.answers ?? [],
          gameAttempts: parsed.gameAttempts ?? [],
          dailyChallenges: parsed.dailyChallenges ?? [],
          achievements: parsed.achievements ?? [],
        };
      } else {
        this.localDb = emptyDb();
        this.persistLocalDb();
      }
    } catch {
      this.localDb = emptyDb();
    }
  }

  private persistLocalDb(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.localDb, null, 2), 'utf-8');
  }

  async ensureDemoSeed(): Promise<void> {
    const existingDemo = await this.findUserByEmail(DEMO_STUDENT_EMAIL);
    if (existingDemo) return;

    const demoPasswordHash = await bcrypt.hash('SmartQuiz2026!', 10);
    const demoUser = await this.createUser({
      name: DEMO_STUDENT_NAME,
      email: DEMO_STUDENT_EMAIL,
      password_hash: demoPasswordHash,
      role: 'student',
      study_goal: 'Prepare for Computer Science & Biology midterm exams',
    });

    const createdQuizzes: Array<{ quiz: QuizRecord; questions: QuizQuestion[] }> = [];
    for (let i = 0; i < SEED_QUIZZES.length; i++) {
      const tpl = SEED_QUIZZES[i];
      const createdAt = new Date(Date.now() - (SEED_QUIZZES.length - i) * 86400_000).toISOString();
      const res = await this.createQuizWithQuestions({
        owner_id: demoUser.id,
        topic: tpl.topic,
        source_text: tpl.source_text,
        difficulty: tpl.difficulty,
        questions: tpl.questions,
        created_at: createdAt,
      });
      createdQuizzes.push(res);
    }

    // Create 2 historical attempts so Dashboard charts and history reflect real database records
    if (createdQuizzes[0]) {
      const qz = createdQuizzes[0];
      await this.saveAttempt({
        quiz_id: qz.quiz.id,
        owner_id: demoUser.id,
        topic: qz.quiz.topic,
        difficulty: qz.quiz.difficulty,
        total_questions: qz.questions.length,
        correct_count: 4,
        incorrect_count: 1,
        unanswered_count: 0,
        score: 4,
        percentage: 80,
        performance_summary:
          'Strong grasp of core ideas. Review the few missed explanations to reach mastery.',
        time_taken: 74,
        submission_token: `seed_attempt_1_${demoUser.id}`,
        submitted_at: new Date(Date.now() - 2 * 86400_000).toISOString(),
        answers: qz.questions.map((q, idx) => ({
          question_id: q.id,
          selected_index: idx === 2 ? (q.correct_index + 1) % 4 : q.correct_index,
          is_correct: idx !== 2,
        })),
      });
    }

    if (createdQuizzes[1]) {
      const qz = createdQuizzes[1];
      await this.saveAttempt({
        quiz_id: qz.quiz.id,
        owner_id: demoUser.id,
        topic: qz.quiz.topic,
        difficulty: qz.quiz.difficulty,
        total_questions: qz.questions.length,
        correct_count: 5,
        incorrect_count: 0,
        unanswered_count: 0,
        score: 5,
        percentage: 100,
        performance_summary:
          'Excellent command of the material. Your recall and conceptual accuracy are exam-ready.',
        time_taken: 62,
        submission_token: `seed_attempt_2_${demoUser.id}`,
        submitted_at: new Date(Date.now() - 86400_000).toISOString(),
        answers: qz.questions.map((q) => ({
          question_id: q.id,
          selected_index: q.correct_index,
          is_correct: true,
        })),
      });
    }

    await this.saveGameAttempt({
      owner_id: demoUser.id,
      game_type: 'speed',
      topic: 'Mixed Study Deck',
      score: 420,
      max_score: 600,
      accuracy: 80,
      details: { answered: 5, streak: 3 },
    });

    await this.unlockAchievement(
      demoUser.id,
      'first_quiz',
      'First Quiz Mastered',
      'Completed your first AI-grounded practice quiz.'
    );
  }

  private toUserProfile(u: StoredUser): UserProfile {
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      studyGoal: u.study_goal,
      createdAt: u.created_at,
    };
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const clean = email.trim().toLowerCase();
    if (this.mode === 'mongodb') {
      const doc = await UserModel.findOne({ email: clean }).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        password_hash: doc.password_hash,
        role: doc.role,
        study_goal: doc.study_goal,
        created_at: new Date(doc.created_at).toISOString(),
      };
    }
    return this.localDb.users.find((u) => u.email === clean) ?? null;
  }

  async findUserById(id: string): Promise<UserProfile | null> {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        role: doc.role,
        studyGoal: doc.study_goal,
        createdAt: new Date(doc.created_at).toISOString(),
      };
    }
    const u = this.localDb.users.find((item) => item.id === id);
    return u ? this.toUserProfile(u) : null;
  }

  async createUser(data: {
    name: string;
    email: string;
    password_hash: string;
    role: 'student' | 'tutor';
    study_goal?: string;
  }): Promise<UserProfile> {
    const cleanEmail = data.email.trim().toLowerCase();
    const goal = data.study_goal?.trim() || 'Master course concepts through active recall';
    if (this.mode === 'mongodb') {
      const doc = await UserModel.create({
        name: data.name.trim(),
        email: cleanEmail,
        password_hash: data.password_hash,
        role: data.role,
        study_goal: goal,
      });
      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        role: doc.role,
        studyGoal: doc.study_goal,
        createdAt: doc.created_at.toISOString(),
      };
    }

    if (this.localDb.users.some((u) => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const stored: StoredUser = {
      id: newId(),
      name: data.name.trim(),
      email: cleanEmail,
      password_hash: data.password_hash,
      role: data.role,
      study_goal: goal,
      created_at: new Date().toISOString(),
    };
    this.localDb.users.push(stored);
    this.persistLocalDb();
    return this.toUserProfile(stored);
  }

  async updateUserProfile(
    userId: string,
    updates: { name?: string; studyGoal?: string }
  ): Promise<UserProfile | null> {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(userId)) return null;
      const setPayload: Record<string, string> = {};
      if (updates.name?.trim()) setPayload.name = updates.name.trim();
      if (updates.studyGoal?.trim()) setPayload.study_goal = updates.studyGoal.trim();
      const doc = await UserModel.findByIdAndUpdate(
        userId,
        { $set: setPayload },
        { new: true }
      ).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        role: doc.role,
        studyGoal: doc.study_goal,
        createdAt: new Date(doc.created_at).toISOString(),
      };
    }

    const user = this.localDb.users.find((u) => u.id === userId);
    if (!user) return null;
    if (updates.name?.trim()) user.name = updates.name.trim();
    if (updates.studyGoal?.trim()) user.study_goal = updates.studyGoal.trim();
    this.persistLocalDb();
    return this.toUserProfile(user);
  }

  async createQuizWithQuestions(input: {
    owner_id: string;
    topic: string;
    source_text: string;
    difficulty: Difficulty;
    questions: Array<{
      stem: string;
      options: [string, string, string, string];
      correct_index: number;
      explanation: string;
      source_excerpt?: string;
    }>;
    created_at?: string;
  }): Promise<{ quiz: QuizRecord; questions: QuizQuestion[] }> {
    const createdAt = input.created_at || new Date().toISOString();

    if (this.mode === 'mongodb') {
      const quizDoc = await QuizModel.create({
        owner_id: input.owner_id,
        topic: input.topic,
        source_text: input.source_text,
        difficulty: input.difficulty,
        question_count: input.questions.length,
        created_at: new Date(createdAt),
      });
      const quizId = String(quizDoc._id);
      const qDocs = await QuestionModel.insertMany(
        input.questions.map((q, idx) => ({
          quiz_id: quizId,
          order: idx + 1,
          stem: q.stem,
          options: q.options,
          correct_index: q.correct_index,
          explanation: q.explanation,
          source_excerpt: q.source_excerpt || '',
        }))
      );
      return {
        quiz: {
          id: quizId,
          owner_id: input.owner_id,
          topic: quizDoc.topic,
          source_text: quizDoc.source_text,
          difficulty: quizDoc.difficulty,
          question_count: quizDoc.question_count,
          created_at: quizDoc.created_at.toISOString(),
        },
        questions: qDocs.map((qd) => ({
          id: String(qd._id),
          quiz_id: quizId,
          order: qd.order,
          stem: qd.stem,
          options: qd.options as [string, string, string, string],
          correct_index: qd.correct_index,
          explanation: qd.explanation,
          source_excerpt: qd.source_excerpt,
        })),
      };
    }

    const quizId = newId();
    const quiz: QuizRecord = {
      id: quizId,
      owner_id: input.owner_id,
      topic: input.topic,
      source_text: input.source_text,
      difficulty: input.difficulty,
      question_count: input.questions.length,
      created_at: createdAt,
    };
    const questions: QuizQuestion[] = input.questions.map((q, idx) => ({
      id: newId(),
      quiz_id: quizId,
      order: idx + 1,
      stem: q.stem,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation,
      source_excerpt: q.source_excerpt || '',
    }));

    this.localDb.quizzes.push(quiz);
    this.localDb.questions.push(...questions);
    this.persistLocalDb();
    return { quiz, questions };
  }

  async listQuizzesByOwner(ownerId: string): Promise<QuizRecord[]> {
    if (this.mode === 'mongodb') {
      const docs = await QuizModel.find({ owner_id: ownerId }).sort({ created_at: -1 }).lean();
      const attempts = await AttemptModel.find({ owner_id: ownerId })
        .sort({ submitted_at: -1 })
        .lean();
      return docs.map((d) => {
        const qId = String(d._id);
        const qAttempts = attempts.filter((a) => a.quiz_id === qId);
        return {
          id: qId,
          owner_id: d.owner_id,
          topic: d.topic,
          source_text: d.source_text,
          difficulty: d.difficulty,
          question_count: d.question_count,
          created_at: new Date(d.created_at).toISOString(),
          latest_percentage: qAttempts[0]?.percentage ?? null,
          attempt_count: qAttempts.length,
        };
      });
    }

    return this.localDb.quizzes
      .filter((q) => q.owner_id === ownerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((q) => {
        const qAttempts = this.localDb.attempts
          .filter((a) => a.quiz_id === q.id && a.owner_id === ownerId)
          .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
        return {
          ...q,
          latest_percentage: qAttempts[0]?.percentage ?? null,
          attempt_count: qAttempts.length,
        };
      });
  }

  async getQuizWithQuestions(
    quizId: string,
    ownerId: string
  ): Promise<{ quiz: QuizRecord; questions: QuizQuestion[] } | null> {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(quizId)) return null;
      const doc = await QuizModel.findOne({ _id: quizId, owner_id: ownerId }).lean();
      if (!doc) return null;
      const qDocs = await QuestionModel.find({ quiz_id: quizId }).sort({ order: 1 }).lean();
      return {
        quiz: {
          id: String(doc._id),
          owner_id: doc.owner_id,
          topic: doc.topic,
          source_text: doc.source_text,
          difficulty: doc.difficulty,
          question_count: doc.question_count,
          created_at: new Date(doc.created_at).toISOString(),
        },
        questions: qDocs.map((qd) => ({
          id: String(qd._id),
          quiz_id: quizId,
          order: qd.order,
          stem: qd.stem,
          options: qd.options as [string, string, string, string],
          correct_index: qd.correct_index,
          explanation: qd.explanation,
          source_excerpt: qd.source_excerpt,
        })),
      };
    }

    const quiz = this.localDb.quizzes.find((q) => q.id === quizId && q.owner_id === ownerId);
    if (!quiz) return null;
    const questions = this.localDb.questions
      .filter((q) => q.quiz_id === quizId)
      .sort((a, b) => a.order - b.order);
    return { quiz, questions };
  }

  async deleteQuiz(quizId: string, ownerId: string): Promise<boolean> {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(quizId)) return false;
      const deleted = await QuizModel.findOneAndDelete({ _id: quizId, owner_id: ownerId });
      if (!deleted) return false;
      await QuestionModel.deleteMany({ quiz_id: quizId });
      const attempts = await AttemptModel.find({ quiz_id: quizId, owner_id: ownerId }).lean();
      const attemptIds = attempts.map((a) => String(a._id));
      await AttemptModel.deleteMany({ quiz_id: quizId, owner_id: ownerId });
      if (attemptIds.length > 0) {
        await AnswerModel.deleteMany({ attempt_id: { $in: attemptIds } });
      }
      return true;
    }

    const idx = this.localDb.quizzes.findIndex(
      (q) => q.id === quizId && q.owner_id === ownerId
    );
    if (idx === -1) return false;
    this.localDb.quizzes.splice(idx, 1);
    this.localDb.questions = this.localDb.questions.filter((q) => q.quiz_id !== quizId);
    const removedAttemptIds = new Set(
      this.localDb.attempts
        .filter((a) => a.quiz_id === quizId && a.owner_id === ownerId)
        .map((a) => a.attempt_id)
    );
    this.localDb.attempts = this.localDb.attempts.filter(
      (a) => !(a.quiz_id === quizId && a.owner_id === ownerId)
    );
    this.localDb.answers = this.localDb.answers.filter(
      (ans) => !removedAttemptIds.has(ans.attempt_id)
    );
    this.persistLocalDb();
    return true;
  }

  async findAttemptBySubmissionToken(
    submissionToken: string,
    ownerId: string
  ): Promise<AttemptResultSummary | null> {
    if (!submissionToken) return null;
    if (this.mode === 'mongodb') {
      const doc = await AttemptModel.findOne({
        submission_token: submissionToken,
        owner_id: ownerId,
      }).lean();
      if (!doc) return null;
      return {
        attempt_id: String(doc._id),
        quiz_id: doc.quiz_id,
        topic: doc.topic,
        difficulty: doc.difficulty,
        total_questions: doc.total_questions,
        correct_count: doc.correct_count,
        incorrect_count: doc.incorrect_count,
        unanswered_count: doc.unanswered_count,
        score: doc.score,
        percentage: doc.percentage,
        time_taken: doc.time_taken,
        performance_summary: doc.performance_summary,
        submitted_at: new Date(doc.submitted_at).toISOString(),
      };
    }

    const found = this.localDb.attempts.find(
      (a) => a.submission_token === submissionToken && a.owner_id === ownerId
    );
    if (!found) return null;
    const { owner_id: _o, submission_token: _t, ...summary } = found;
    return summary;
  }

  async saveAttempt(input: {
    quiz_id: string;
    owner_id: string;
    topic: string;
    difficulty: Difficulty;
    total_questions: number;
    correct_count: number;
    incorrect_count: number;
    unanswered_count: number;
    score: number;
    percentage: number;
    performance_summary: string;
    time_taken: number | null;
    submission_token: string;
    submitted_at?: string;
    answers: Array<{
      question_id: string;
      selected_index: number | null;
      is_correct: boolean;
    }>;
  }): Promise<AttemptResultSummary> {
    const submittedAt = input.submitted_at || new Date().toISOString();

    if (this.mode === 'mongodb') {
      const attemptDoc = await AttemptModel.create({
        quiz_id: input.quiz_id,
        owner_id: input.owner_id,
        topic: input.topic,
        difficulty: input.difficulty,
        total_questions: input.total_questions,
        correct_count: input.correct_count,
        incorrect_count: input.incorrect_count,
        unanswered_count: input.unanswered_count,
        score: input.score,
        percentage: input.percentage,
        performance_summary: input.performance_summary,
        time_taken: input.time_taken,
        submission_token: input.submission_token,
        submitted_at: new Date(submittedAt),
      });
      const attemptId = String(attemptDoc._id);
      await AnswerModel.insertMany(
        input.answers.map((ans) => ({
          attempt_id: attemptId,
          question_id: ans.question_id,
          selected_index: ans.selected_index,
          is_correct: ans.is_correct,
        }))
      );
      return {
        attempt_id: attemptId,
        quiz_id: input.quiz_id,
        topic: input.topic,
        difficulty: input.difficulty,
        total_questions: input.total_questions,
        correct_count: input.correct_count,
        incorrect_count: input.incorrect_count,
        unanswered_count: input.unanswered_count,
        score: input.score,
        percentage: input.percentage,
        time_taken: input.time_taken,
        performance_summary: input.performance_summary,
        submitted_at: submittedAt,
      };
    }

    const attemptId = newId();
    const storedAttempt: StoredAttempt = {
      attempt_id: attemptId,
      quiz_id: input.quiz_id,
      owner_id: input.owner_id,
      topic: input.topic,
      difficulty: input.difficulty,
      total_questions: input.total_questions,
      correct_count: input.correct_count,
      incorrect_count: input.incorrect_count,
      unanswered_count: input.unanswered_count,
      score: input.score,
      percentage: input.percentage,
      performance_summary: input.performance_summary,
      time_taken: input.time_taken,
      submission_token: input.submission_token,
      submitted_at: submittedAt,
    };

    this.localDb.attempts.push(storedAttempt);
    for (const ans of input.answers) {
      this.localDb.answers.push({
        id: newId(),
        attempt_id: attemptId,
        question_id: ans.question_id,
        selected_index: ans.selected_index,
        is_correct: ans.is_correct,
      });
    }
    this.persistLocalDb();

    const { owner_id: _o, submission_token: _t, ...summary } = storedAttempt;
    return summary;
  }

  async getAttemptResults(
    attemptId: string,
    ownerId: string
  ): Promise<AttemptResultSummary | null> {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(attemptId)) return null;
      const doc = await AttemptModel.findOne({ _id: attemptId, owner_id: ownerId }).lean();
      if (!doc) return null;
      return {
        attempt_id: String(doc._id),
        quiz_id: doc.quiz_id,
        topic: doc.topic,
        difficulty: doc.difficulty,
        total_questions: doc.total_questions,
        correct_count: doc.correct_count,
        incorrect_count: doc.incorrect_count,
        unanswered_count: doc.unanswered_count,
        score: doc.score,
        percentage: doc.percentage,
        time_taken: doc.time_taken,
        performance_summary: doc.performance_summary,
        submitted_at: new Date(doc.submitted_at).toISOString(),
      };
    }

    const found = this.localDb.attempts.find(
      (a) => a.attempt_id === attemptId && a.owner_id === ownerId
    );
    if (!found) return null;
    const { owner_id: _o, submission_token: _t, ...summary } = found;
    return summary;
  }

  async getAttemptAnswers(attemptId: string): Promise<StoredAnswer[]> {
    if (this.mode === 'mongodb') {
      const docs = await AnswerModel.find({ attempt_id: attemptId }).lean();
      return docs.map((d) => ({
        id: String(d._id),
        attempt_id: d.attempt_id,
        question_id: d.question_id,
        selected_index: d.selected_index,
        is_correct: d.is_correct,
      }));
    }
    return this.localDb.answers.filter((a) => a.attempt_id === attemptId);
  }

  async unlockAchievement(
    ownerId: string,
    code: string,
    title: string,
    description: string
  ): Promise<void> {
    if (this.mode === 'mongodb') {
      await AchievementModel.updateOne(
        { owner_id: ownerId, code },
        { $setOnInsert: { owner_id: ownerId, code, title, description, unlocked_at: new Date() } },
        { upsert: true }
      );
      return;
    }

    const exists = this.localDb.achievements.some(
      (a) => a.owner_id === ownerId && a.code === code
    );
    if (!exists) {
      this.localDb.achievements.push({
        id: newId(),
        owner_id: ownerId,
        code,
        title,
        description,
        unlocked_at: new Date().toISOString(),
      });
      this.persistLocalDb();
    }
  }

  async saveGameAttempt(input: {
    owner_id: string;
    game_type: GameType;
    topic: string;
    score: number;
    max_score: number;
    accuracy: number;
    details: Record<string, string | number | boolean>;
  }): Promise<GameAttemptRecord> {
    const playedAt = new Date().toISOString();

    if (this.mode === 'mongodb') {
      const doc = await GameAttemptModel.create({
        owner_id: input.owner_id,
        game_type: input.game_type,
        topic: input.topic,
        score: input.score,
        max_score: input.max_score,
        accuracy: input.accuracy,
        details: input.details,
        played_at: new Date(playedAt),
      });
      return {
        id: String(doc._id),
        owner_id: doc.owner_id,
        game_type: doc.game_type,
        topic: doc.topic,
        score: doc.score,
        max_score: doc.max_score,
        accuracy: doc.accuracy,
        details: doc.details as Record<string, string | number | boolean>,
        played_at: doc.played_at.toISOString(),
      };
    }

    const record: GameAttemptRecord = {
      id: newId(),
      owner_id: input.owner_id,
      game_type: input.game_type,
      topic: input.topic,
      score: input.score,
      max_score: input.max_score,
      accuracy: input.accuracy,
      details: input.details,
      played_at: playedAt,
    };
    this.localDb.gameAttempts.push(record);
    this.persistLocalDb();
    return record;
  }

  async getTodayDailyChallenge(
    ownerId: string,
    dateKey: string = getTodayDateKey()
  ): Promise<StoredDailyChallenge | null> {
    if (this.mode === 'mongodb') {
      const doc = await DailyChallengeModel.findOne({
        owner_id: ownerId,
        challenge_date: dateKey,
      }).lean();
      if (!doc) return null;
      return {
        id: String(doc._id),
        owner_id: doc.owner_id,
        challenge_date: doc.challenge_date,
        score: doc.score,
        total_questions: doc.total_questions,
        percentage: doc.percentage,
        completed_at: new Date(doc.completed_at).toISOString(),
      };
    }
    return (
      this.localDb.dailyChallenges.find(
        (d) => d.owner_id === ownerId && d.challenge_date === dateKey
      ) ?? null
    );
  }

  async saveDailyChallenge(input: {
    owner_id: string;
    challenge_date: string;
    score: number;
    total_questions: number;
    percentage: number;
  }): Promise<StoredDailyChallenge> {
    const existing = await this.getTodayDailyChallenge(input.owner_id, input.challenge_date);
    if (existing) {
      throw new Error('Daily challenge for today has already been completed.');
    }

    const completedAt = new Date().toISOString();
    if (this.mode === 'mongodb') {
      const doc = await DailyChallengeModel.create({
        owner_id: input.owner_id,
        challenge_date: input.challenge_date,
        score: input.score,
        total_questions: input.total_questions,
        percentage: input.percentage,
        completed_at: new Date(completedAt),
      });
      return {
        id: String(doc._id),
        owner_id: doc.owner_id,
        challenge_date: doc.challenge_date,
        score: doc.score,
        total_questions: doc.total_questions,
        percentage: doc.percentage,
        completed_at: doc.completed_at.toISOString(),
      };
    }

    const record: StoredDailyChallenge = {
      id: newId(),
      owner_id: input.owner_id,
      challenge_date: input.challenge_date,
      score: input.score,
      total_questions: input.total_questions,
      percentage: input.percentage,
      completed_at: completedAt,
    };
    this.localDb.dailyChallenges.push(record);
    this.persistLocalDb();
    return record;
  }

  async getArenaData(ownerId: string): Promise<{
    quizzesWithQuestions: Array<{ quiz: QuizRecord; questions: QuizQuestion[] }>;
    gameAttempts: GameAttemptRecord[];
    todayChallenge: StoredDailyChallenge | null;
  }> {
    const quizzes = await this.listQuizzesByOwner(ownerId);
    const quizzesWithQuestions: Array<{ quiz: QuizRecord; questions: QuizQuestion[] }> = [];
    for (const q of quizzes) {
      const full = await this.getQuizWithQuestions(q.id, ownerId);
      if (full && full.questions.length > 0) {
        quizzesWithQuestions.push(full);
      }
    }

    let gameAttempts: GameAttemptRecord[] = [];
    if (this.mode === 'mongodb') {
      const docs = await GameAttemptModel.find({ owner_id: ownerId })
        .sort({ played_at: -1 })
        .limit(30)
        .lean();
      gameAttempts = docs.map((d) => ({
        id: String(d._id),
        owner_id: d.owner_id,
        game_type: d.game_type,
        topic: d.topic,
        score: d.score,
        max_score: d.max_score,
        accuracy: d.accuracy,
        details: (d.details ?? {}) as Record<string, string | number | boolean>,
        played_at: new Date(d.played_at).toISOString(),
      }));
    } else {
      gameAttempts = this.localDb.gameAttempts
        .filter((g) => g.owner_id === ownerId)
        .sort((a, b) => b.played_at.localeCompare(a.played_at))
        .slice(0, 30);
    }

    const todayChallenge = await this.getTodayDailyChallenge(ownerId, getTodayDateKey());
    return { quizzesWithQuestions, gameAttempts, todayChallenge };
  }

  async getDashboardData(ownerId: string): Promise<DashboardResponse> {
    const quizzes = await this.listQuizzesByOwner(ownerId);

    let attempts: AttemptResultSummary[] = [];
    let achievements: AchievementRecord[] = [];
    let gameAttempts: GameAttemptRecord[] = [];

    if (this.mode === 'mongodb') {
      const attemptDocs = await AttemptModel.find({ owner_id: ownerId })
        .sort({ submitted_at: -1 })
        .lean();
      attempts = attemptDocs.map((doc) => ({
        attempt_id: String(doc._id),
        quiz_id: doc.quiz_id,
        topic: doc.topic,
        difficulty: doc.difficulty,
        total_questions: doc.total_questions,
        correct_count: doc.correct_count,
        incorrect_count: doc.incorrect_count,
        unanswered_count: doc.unanswered_count,
        score: doc.score,
        percentage: doc.percentage,
        time_taken: doc.time_taken,
        performance_summary: doc.performance_summary,
        submitted_at: new Date(doc.submitted_at).toISOString(),
      }));

      const achDocs = await AchievementModel.find({ owner_id: ownerId })
        .sort({ unlocked_at: -1 })
        .lean();
      achievements = achDocs.map((a) => ({
        id: String(a._id),
        code: a.code,
        title: a.title,
        description: a.description,
        unlocked_at: new Date(a.unlocked_at).toISOString(),
      }));

      const gameDocs = await GameAttemptModel.find({ owner_id: ownerId })
        .sort({ played_at: -1 })
        .limit(10)
        .lean();
      gameAttempts = gameDocs.map((d) => ({
        id: String(d._id),
        owner_id: d.owner_id,
        game_type: d.game_type,
        topic: d.topic,
        score: d.score,
        max_score: d.max_score,
        accuracy: d.accuracy,
        details: (d.details ?? {}) as Record<string, string | number | boolean>,
        played_at: new Date(d.played_at).toISOString(),
      }));
    } else {
      attempts = this.localDb.attempts
        .filter((a) => a.owner_id === ownerId)
        .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
        .map(({ owner_id: _o, submission_token: _t, ...rest }) => rest);

      achievements = this.localDb.achievements
        .filter((a) => a.owner_id === ownerId)
        .sort((a, b) => b.unlocked_at.localeCompare(a.unlocked_at))
        .map(({ owner_id: _o, ...rest }) => rest);

      gameAttempts = this.localDb.gameAttempts
        .filter((g) => g.owner_id === ownerId)
        .sort((a, b) => b.played_at.localeCompare(a.played_at))
        .slice(0, 10);
    }

    const totalQuizzes = quizzes.length;
    const totalAttempts = attempts.length;
    const averageScore =
      totalAttempts > 0
        ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts)
        : 0;
    const bestScore =
      totalAttempts > 0 ? Math.max(...attempts.map((a) => a.percentage)) : 0;

    // Learning progress: combines unique attempted quizzes coverage + average accuracy
    const attemptedQuizIds = new Set(attempts.map((a) => a.quiz_id));
    const coverageRatio = totalQuizzes > 0 ? attemptedQuizIds.size / totalQuizzes : 0;
    const learningProgress =
      totalQuizzes === 0
        ? 0
        : Math.min(100, Math.round(coverageRatio * 40 + averageScore * 0.6));

    // Activity series grouped by date (chronological)
    const byDate = new Map<string, { sum: number; count: number }>();
    for (const att of [...attempts].reverse()) {
      const dateKey = att.submitted_at.slice(0, 10);
      const entry = byDate.get(dateKey) ?? { sum: 0, count: 0 };
      entry.sum += att.percentage;
      entry.count += 1;
      byDate.set(dateKey, entry);
    }

    const activitySeries = Array.from(byDate.entries()).map(([date, val]) => {
      const d = new Date(`${date}T00:00:00Z`);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        date,
        label,
        avgScore: Math.round(val.sum / val.count),
        attempts: val.count,
      };
    });

    return {
      stats: {
        totalQuizzes,
        totalAttempts,
        averageScore,
        bestScore,
        learningProgress,
        gamesPlayed: gameAttempts.length,
      },
      activitySeries,
      recentQuizzes: quizzes.slice(0, 6),
      recentAttempts: attempts.slice(0, 6),
      achievements,
      recentGames: gameAttempts,
    };
  }
}

export const db = new DatabaseService();
