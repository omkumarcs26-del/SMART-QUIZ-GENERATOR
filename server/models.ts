import mongoose, { Schema, type Document } from 'mongoose';
import type { Difficulty, GameType } from '../shared/types';

export interface UserDoc extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  password_hash: string;
  role: 'student' | 'tutor';
  study_goal: string;
  created_at: Date;
}

const UserSchema = new Schema<UserDoc>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['student', 'tutor'], default: 'student' },
  study_goal: { type: String, default: 'Master course fundamentals through active recall' },
  created_at: { type: Date, default: Date.now },
});

export interface QuizDoc extends Document {
  _id: mongoose.Types.ObjectId;
  owner_id: string;
  topic: string;
  source_text: string;
  difficulty: Difficulty;
  question_count: number;
  created_at: Date;
}

const QuizSchema = new Schema<QuizDoc>({
  owner_id: { type: String, required: true, index: true },
  topic: { type: String, required: true, trim: true },
  source_text: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  question_count: { type: Number, required: true, min: 1, max: 30 },
  created_at: { type: Date, default: Date.now, index: true },
});
QuizSchema.index({ owner_id: 1, created_at: -1 });

export interface QuestionDoc extends Document {
  _id: mongoose.Types.ObjectId;
  quiz_id: string;
  order: number;
  stem: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  source_excerpt: string;
}

const QuestionSchema = new Schema<QuestionDoc>({
  quiz_id: { type: String, required: true, index: true },
  order: { type: Number, required: true },
  stem: { type: String, required: true },
  options: {
    type: [String],
    required: true,
    validate: {
      validator: (arr: string[]) => Array.isArray(arr) && arr.length === 4,
      message: 'Question must have exactly 4 options',
    },
  },
  correct_index: { type: Number, required: true, min: 0, max: 3 },
  explanation: { type: String, required: true },
  source_excerpt: { type: String, default: '' },
});
QuestionSchema.index({ quiz_id: 1, order: 1 });

export interface AttemptDoc extends Document {
  _id: mongoose.Types.ObjectId;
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
  submitted_at: Date;
}

const AttemptSchema = new Schema<AttemptDoc>({
  quiz_id: { type: String, required: true, index: true },
  owner_id: { type: String, required: true, index: true },
  topic: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  total_questions: { type: Number, required: true },
  correct_count: { type: Number, required: true },
  incorrect_count: { type: Number, required: true },
  unanswered_count: { type: Number, required: true },
  score: { type: Number, required: true },
  percentage: { type: Number, required: true },
  performance_summary: { type: String, required: true },
  time_taken: { type: Number, default: null },
  submission_token: { type: String, required: true, unique: true },
  submitted_at: { type: Date, default: Date.now, index: true },
});
AttemptSchema.index({ owner_id: 1, submitted_at: -1 });

export interface AnswerDoc extends Document {
  _id: mongoose.Types.ObjectId;
  attempt_id: string;
  question_id: string;
  selected_index: number | null;
  is_correct: boolean;
}

const AnswerSchema = new Schema<AnswerDoc>({
  attempt_id: { type: String, required: true, index: true },
  question_id: { type: String, required: true },
  selected_index: { type: Number, default: null },
  is_correct: { type: Boolean, required: true },
});

export interface GameAttemptDoc extends Document {
  _id: mongoose.Types.ObjectId;
  owner_id: string;
  game_type: GameType;
  topic: string;
  score: number;
  max_score: number;
  accuracy: number;
  details: Record<string, string | number | boolean>;
  played_at: Date;
}

const GameAttemptSchema = new Schema<GameAttemptDoc>({
  owner_id: { type: String, required: true, index: true },
  game_type: {
    type: String,
    enum: ['speed', 'daily', 'survival', 'topic_battle', 'flashcard'],
    required: true,
  },
  topic: { type: String, required: true },
  score: { type: Number, required: true },
  max_score: { type: Number, required: true },
  accuracy: { type: Number, required: true },
  details: { type: Schema.Types.Mixed, default: {} },
  played_at: { type: Date, default: Date.now, index: true },
});
GameAttemptSchema.index({ owner_id: 1, game_type: 1, played_at: -1 });

export interface DailyChallengeDoc extends Document {
  _id: mongoose.Types.ObjectId;
  owner_id: string;
  challenge_date: string;
  score: number;
  total_questions: number;
  percentage: number;
  completed_at: Date;
}

const DailyChallengeSchema = new Schema<DailyChallengeDoc>({
  owner_id: { type: String, required: true },
  challenge_date: { type: String, required: true },
  score: { type: Number, required: true },
  total_questions: { type: Number, required: true },
  percentage: { type: Number, required: true },
  completed_at: { type: Date, default: Date.now },
});
DailyChallengeSchema.index({ owner_id: 1, challenge_date: 1 }, { unique: true });

export interface AchievementDoc extends Document {
  _id: mongoose.Types.ObjectId;
  owner_id: string;
  code: string;
  title: string;
  description: string;
  unlocked_at: Date;
}

const AchievementSchema = new Schema<AchievementDoc>({
  owner_id: { type: String, required: true },
  code: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  unlocked_at: { type: Date, default: Date.now },
});
AchievementSchema.index({ owner_id: 1, code: 1 }, { unique: true });

export const UserModel = mongoose.models.User || mongoose.model<UserDoc>('User', UserSchema);
export const QuizModel = mongoose.models.Quiz || mongoose.model<QuizDoc>('Quiz', QuizSchema);
export const QuestionModel =
  mongoose.models.Question || mongoose.model<QuestionDoc>('Question', QuestionSchema);
export const AttemptModel =
  mongoose.models.Attempt || mongoose.model<AttemptDoc>('Attempt', AttemptSchema);
export const AnswerModel =
  mongoose.models.Answer || mongoose.model<AnswerDoc>('Answer', AnswerSchema);
export const GameAttemptModel =
  mongoose.models.GameAttempt ||
  mongoose.model<GameAttemptDoc>('GameAttempt', GameAttemptSchema);
export const DailyChallengeModel =
  mongoose.models.DailyChallenge ||
  mongoose.model<DailyChallengeDoc>('DailyChallenge', DailyChallengeSchema);
export const AchievementModel =
  mongoose.models.Achievement ||
  mongoose.model<AchievementDoc>('Achievement', AchievementSchema);
