export const SPEED_CHALLENGE_DURATION_SEC = 60;
export const SURVIVAL_MAX_MISTAKES = 3;

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateSpeedQuestionPoints(isCorrect: boolean, streak: number): {
  pointsEarned: number;
  nextStreak: number;
} {
  if (!isCorrect) {
    return { pointsEarned: 0, nextStreak: 0 };
  }
  const nextStreak = streak + 1;
  const streakBonus = Math.min(nextStreak - 1, 5) * 20;
  return {
    pointsEarned: 100 + streakBonus,
    nextStreak,
  };
}

export interface SurvivalState {
  livesRemaining: number;
  mistakesMade: number;
  score: number;
  streak: number;
  currentIndex: number;
  status: 'playing' | 'won' | 'lost';
}

export function createInitialSurvivalState(maxMistakes = SURVIVAL_MAX_MISTAKES): SurvivalState {
  return {
    livesRemaining: maxMistakes,
    mistakesMade: 0,
    score: 0,
    streak: 0,
    currentIndex: 0,
    status: 'playing',
  };
}

export function stepSurvivalState(
  state: SurvivalState,
  isCorrect: boolean,
  totalQuestions: number
): SurvivalState {
  if (state.status !== 'playing') {
    return state;
  }

  const nextIndex = state.currentIndex + 1;
  if (isCorrect) {
    const nextStreak = state.streak + 1;
    const nextScore = state.score + 100 + Math.min(nextStreak - 1, 4) * 25;
    const finished = nextIndex >= totalQuestions;
    return {
      ...state,
      score: nextScore,
      streak: nextStreak,
      currentIndex: nextIndex,
      status: finished ? 'won' : 'playing',
    };
  }

  const nextLives = Math.max(0, state.livesRemaining - 1);
  const nextMistakes = state.mistakesMade + 1;
  if (nextLives <= 0) {
    return {
      ...state,
      livesRemaining: 0,
      mistakesMade: nextMistakes,
      streak: 0,
      currentIndex: nextIndex,
      status: 'lost',
    };
  }

  const finished = nextIndex >= totalQuestions;
  return {
    ...state,
    livesRemaining: nextLives,
    mistakesMade: nextMistakes,
    streak: 0,
    currentIndex: nextIndex,
    status: finished ? 'won' : 'playing',
  };
}

export function calculateFlashcardMastery(
  masteredCount: number,
  totalCards: number
): number {
  if (totalCards <= 0) return 0;
  return Math.round((masteredCount / totalCards) * 100);
}
