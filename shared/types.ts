export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type QuestionCount = 5 | 10 | 15;
export type GameType = 'speed' | 'daily' | 'survival' | 'topic_battle' | 'flashcard';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'tutor';
  studyGoal: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  order: number;
  stem: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  source_excerpt?: string;
}

export interface SanitizedQuestion {
  id: string;
  quiz_id: string;
  order: number;
  stem: string;
  options: [string, string, string, string];
}

export interface GeneratedQuestionDraft {
  stem: string;
  options: string[];
  correct_index: number;
  explanation: string;
  source_excerpt?: string;
}

export interface QuizRecord {
  id: string;
  owner_id: string;
  topic: string;
  source_text: string;
  difficulty: Difficulty;
  question_count: number;
  created_at: string;
  latest_percentage?: number | null;
  attempt_count?: number;
}

export interface QuizDetailResponse {
  quiz: Omit<QuizRecord, 'source_text'> & { source_preview: string };
  questions: SanitizedQuestion[];
}

export interface AttemptAnswerInput {
  question_id: string;
  selected_index: number | null;
}

export interface AttemptResultSummary {
  attempt_id: string;
  quiz_id: string;
  topic: string;
  difficulty: Difficulty;
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  score: number;
  percentage: number;
  time_taken: number | null;
  performance_summary: string;
  submitted_at: string;
}

export interface QuestionReviewItem {
  question_id: string;
  order: number;
  stem: string;
  options: [string, string, string, string];
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  status: 'correct' | 'incorrect' | 'unanswered';
  explanation: string;
  source_excerpt: string;
}

export interface AttemptReviewResponse {
  summary: AttemptResultSummary;
  source_text: string;
  items: QuestionReviewItem[];
}

export interface AchievementRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  unlocked_at: string;
}

export interface GameAttemptRecord {
  id: string;
  owner_id: string;
  game_type: GameType;
  topic: string;
  score: number;
  max_score: number;
  accuracy: number;
  details: Record<string, string | number | boolean>;
  played_at: string;
}

export interface DashboardResponse {
  stats: {
    totalQuizzes: number;
    totalAttempts: number;
    averageScore: number;
    bestScore: number;
    learningProgress: number;
    gamesPlayed: number;
  };
  activitySeries: Array<{
    date: string;
    label: string;
    avgScore: number;
    attempts: number;
  }>;
  recentQuizzes: QuizRecord[];
  recentAttempts: AttemptResultSummary[];
  achievements: AchievementRecord[];
  recentGames: GameAttemptRecord[];
}
