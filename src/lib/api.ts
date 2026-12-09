import type {
  AttemptAnswerInput,
  AttemptResultSummary,
  AttemptReviewResponse,
  DashboardResponse,
  Difficulty,
  GameAttemptRecord,
  GameType,
  QuestionCount,
  QuizDetailResponse,
  QuizRecord,
  UserProfile,
} from '../../shared/types';

let memoryBearerToken: string | null = null;

export function setMemoryToken(token: string | null) {
  memoryBearerToken = token;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'SmartQuizApp',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (memoryBearerToken) {
    headers['Authorization'] = `Bearer ${memoryBearerToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${res.status}`,
      res.status,
      data.code
    );
  }
  return data as T;
}

export interface GeneratedQuizPreview {
  topic: string;
  difficulty: Difficulty;
  source_text: string;
  questions: Array<{
    stem: string;
    options: [string, string, string, string];
    correct_index: number;
    explanation: string;
    source_excerpt: string;
  }>;
  noteNotice: string | null;
}

export interface ArenaQuestion {
  id: string;
  topic: string;
  stem: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  source_excerpt: string;
}

export interface ArenaStateResponse {
  dailyDate: string;
  todayChallenge: {
    id: string;
    challenge_date: string;
    score: number;
    total_questions: number;
    percentage: number;
    completed_at: string;
  } | null;
  dailyQuestions: Array<{
    id: string;
    topic: string;
    stem: string;
    options: [string, string, string, string];
  }>;
  decks: Array<{
    quizId: string;
    topic: string;
    difficulty: Difficulty;
    questions: ArenaQuestion[];
  }>;
  gameAttempts: GameAttemptRecord[];
  personalBests: Record<string, number>;
}

export const api = {
  health: () =>
    request<{ status: string; storage: string; aiConfigured: boolean }>('/api/health'),

  session: () =>
    request<{ authenticated: boolean; user: UserProfile | null }>('/api/auth/session'),

  me: () => request<{ user: UserProfile }>('/api/auth/me'),

  login: async (email: string, password: string) => {
    const res = await request<{ user: UserProfile; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setMemoryToken(res.token);
    return res.user;
  },

  register: async (payload: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'tutor';
    studyGoal?: string;
  }) => {
    const res = await request<{ user: UserProfile; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setMemoryToken(res.token);
    return res.user;
  },

  demoLogin: async () => {
    const res = await request<{ user: UserProfile; token: string }>('/api/auth/demo', {
      method: 'POST',
    });
    setMemoryToken(res.token);
    return res.user;
  },

  logout: async () => {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    setMemoryToken(null);
  },

  updateProfile: (payload: { name?: string; studyGoal?: string }) =>
    request<{ user: UserProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  dashboard: () => request<DashboardResponse>('/api/dashboard'),

  generateQuiz: (payload: {
    topic: string;
    sourceText: string;
    questionCount: QuestionCount;
    difficulty: Difficulty;
  }) =>
    request<GeneratedQuizPreview>('/api/quizzes/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveQuiz: (payload: {
    topic: string;
    sourceText: string;
    difficulty: Difficulty;
    questions: GeneratedQuizPreview['questions'];
  }) =>
    request<{ quiz: QuizRecord; questionCount: number }>('/api/quizzes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listQuizzes: () => request<{ quizzes: QuizRecord[] }>('/api/quizzes'),

  getQuiz: (quizId: string) => request<QuizDetailResponse>(`/api/quizzes/${quizId}`),

  deleteQuiz: (quizId: string) =>
    request<{ ok: boolean }>(`/api/quizzes/${quizId}`, { method: 'DELETE' }),

  submitAttempt: (
    quizId: string,
    payload: {
      answers: AttemptAnswerInput[];
      time_taken: number | null;
      submission_token: string;
    }
  ) =>
    request<{ attempt: AttemptResultSummary; duplicatePrevented?: boolean }>(
      `/api/quizzes/${quizId}/attempts`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getAttemptResults: (attemptId: string) =>
    request<{ summary: AttemptResultSummary }>(`/api/attempts/${attemptId}/results`),

  getAttemptReview: (attemptId: string) =>
    request<AttemptReviewResponse>(`/api/attempts/${attemptId}/review`),

  getArenaState: () => request<ArenaStateResponse>('/api/arena/state'),

  submitDailyChallenge: (answers: AttemptAnswerInput[]) =>
    request<{
      challenge: {
        id: string;
        challenge_date: string;
        score: number;
        total_questions: number;
        percentage: number;
      };
      review: Array<{
        question_id: string;
        stem: string;
        selected_index: number | null;
        correct_index: number;
        is_correct: boolean;
        explanation: string;
      }>;
    }>('/api/arena/daily/submit', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  saveGameAttempt: (payload: {
    game_type: GameType;
    topic: string;
    score: number;
    max_score: number;
    accuracy: number;
    details: Record<string, string | number | boolean>;
  }) =>
    request<{ gameAttempt: GameAttemptRecord }>('/api/arena/game-attempts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
