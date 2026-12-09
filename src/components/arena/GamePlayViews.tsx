import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Heart,
  Layers,
  RotateCw,
  Shield,
  Swords,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { api, ApiError, type ArenaQuestion, type ArenaStateResponse } from '../../lib/api';
import {
  SPEED_CHALLENGE_DURATION_SEC,
  SURVIVAL_MAX_MISTAKES,
  calculateFlashcardMastery,
  calculateSpeedQuestionPoints,
  createInitialSurvivalState,
  stepSurvivalState,
} from '../../../shared/gameRules';
import { CircularProgress } from '../ui/CircularProgress';

interface GameExitProps {
  onBack: () => void;
  onSaved: () => Promise<void>;
}

// ==================== GAME 1: SPEED CHALLENGE ====================
export function SpeedChallengeGame({
  questions,
  onBack,
  onSaved,
}: { questions: ArenaQuestion[] } & GameExitProps) {
  const [pool] = useState<ArenaQuestion[]>(() =>
    [...questions].sort(() => Math.random() - 0.5)
  );
  const [secondsLeft, setSecondsLeft] = useState(SPEED_CHALLENGE_DURATION_SEC);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const savedOnceRef = useRef(false);

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  const persistResult = async (finalScore: number, finalCorrect: number, finalTotal: number) => {
    if (savedOnceRef.current) return;
    savedOnceRef.current = true;
    setSaving(true);
    try {
      const accuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
      await api.saveGameAttempt({
        game_type: 'speed',
        topic: 'Speed Challenge Sprint',
        score: finalScore,
        max_score: Math.max(finalScore, finalTotal * 120, 500),
        accuracy,
        details: { correct: finalCorrect, answered: finalTotal },
      });
      setSavedOk(true);
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (finished && !savedOnceRef.current) {
      void persistResult(score, correctCount, answeredCount);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const current = pool[index % pool.length];

  const handleAnswer = (optIdx: number) => {
    if (finished || feedback !== null) return;
    const isCorrect = optIdx === current.correct_index;
    const { pointsEarned, nextStreak } = calculateSpeedQuestionPoints(isCorrect, streak);
    const nextScore = score + pointsEarned;
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    const nextAnswered = answeredCount + 1;

    setScore(nextScore);
    setStreak(nextStreak);
    setCorrectCount(nextCorrect);
    setAnsweredCount(nextAnswered);
    setFeedback(isCorrect ? 'correct' : 'wrong');

    window.setTimeout(() => {
      setFeedback(null);
      if (index + 1 >= pool.length) {
        setFinished(true);
      } else {
        setIndex((i) => i + 1);
      }
    }, 350);
  };

  if (finished) {
    const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    return (
      <div className="ticket-card animate-fade-up rounded-[28px] p-8 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
          <Trophy className="h-7 w-7" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900">
          Speed Challenge Complete
        </h2>
        <p className="font-hand mt-1 text-xl text-pink-700">
          {saving ? 'Saving your run...' : savedOk ? 'Score saved to your profile!' : 'Great sprint!'}
        </p>
        <div className="mt-6 flex justify-center">
          <CircularProgress
            percentage={accuracy}
            accent={accuracy >= 75 ? 'emerald' : 'creative'}
            sublabel="Accuracy"
          />
        </div>
        <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
          <div className="surface-organic border border-orange-200 bg-orange-50/70 p-4">
            <p className="text-xs font-semibold text-orange-800">Score</p>
            <p className="font-mono mt-1 text-2xl font-bold text-slate-900 tabular-nums">{score}</p>
          </div>
          <div className="surface-organic-alt border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs font-semibold text-emerald-800">Correct</p>
            <p className="font-mono mt-1 text-2xl font-bold text-emerald-900 tabular-nums">
              {correctCount}/{answeredCount}
            </p>
          </div>
          <div className="surface-organic border border-violet-200 bg-violet-50/70 p-4">
            <p className="text-xs font-semibold text-violet-800">Accuracy</p>
            <p className="font-mono mt-1 text-2xl font-bold text-violet-900 tabular-nums">
              {accuracy}%
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          Back to Quiz Arena
        </button>
      </div>
    );
  }

  const timePct = Math.round((secondsLeft / SPEED_CHALLENGE_DURATION_SEC) * 100);

  return (
    <div className="surface-notebook surface-organic overflow-hidden">
      <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-50 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit Sprint
          </button>
          <div className="flex items-center gap-4 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-yellow-100">
              <Flame className="h-4 w-4" />
              Streak {streak}
            </span>
            <span className="font-mono text-sm font-bold text-white">Score: {score}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-sm font-bold ${
                secondsLeft <= 10 ? 'bg-rose-800 text-white animate-pulse' : 'bg-white/25 text-white'
              }`}
            >
              <Timer className="h-4 w-4" />
              {secondsLeft}s
            </span>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              secondsLeft <= 10 ? 'bg-rose-200' : 'bg-yellow-200'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <p className="text-xs font-bold text-orange-700 tabular-nums">
          {current.topic} · Question {index + 1} of {pool.length}
        </p>
        <h2 className="font-display mt-2 text-xl font-bold text-slate-900">{current.stem}</h2>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAnswer(idx)}
              className="group flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/40 px-4 py-3.5 text-left text-sm font-medium text-slate-800 transition-colors hover:border-orange-400 hover:bg-orange-50 cursor-pointer"
            >
              <span className="font-mono inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-bold text-orange-700 shadow-xs group-hover:bg-orange-500 group-hover:text-white">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{opt}</span>
            </button>
          ))}
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-2xl px-4 py-2.5 text-sm font-semibold ${
              feedback === 'correct'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback === 'correct' ? 'Correct! Streak bonus active.' : 'Incorrect! Streak reset.'}
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== GAME 2: DAILY QUIZ ====================
export function DailyQuizGame({
  arena,
  onBack,
  onSaved,
}: { arena: ArenaStateResponse } & GameExitProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    score: number;
    total: number;
    percentage: number;
    review: Array<{
      question_id: string;
      stem: string;
      is_correct: boolean;
      explanation: string;
    }>;
  } | null>(null);

  if (arena.todayChallenge && !result) {
    return (
      <div className="ticket-card animate-fade-up rounded-[28px] p-8 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CalendarCheck className="h-7 w-7" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900">
          Daily Quiz Completed ({arena.dailyDate})
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Duplicate daily completion is locked. Here is your saved result for today:
        </p>
        <div className="mt-6 flex justify-center">
          <CircularProgress
            percentage={arena.todayChallenge.percentage}
            accent="emerald"
            sublabel={`${arena.todayChallenge.score} / ${arena.todayChallenge.total_questions}`}
          />
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          Back to Quiz Arena
        </button>
      </div>
    );
  }

  const questions = arena.dailyQuestions;
  if (questions.length === 0) {
    return (
      <div className="surface-notebook surface-organic p-8 text-center">
        <p className="text-sm text-slate-600">Create at least one quiz to unlock Daily Quiz.</p>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-4 rounded-2xl px-5 py-2 text-sm font-bold cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="ticket-card animate-fade-up rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-violet-200 pb-5">
          <div>
            <p className="font-hand text-xl text-emerald-700">
              Daily Challenge Saved · {arena.dailyDate}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-slate-900">
              Score: {result.score} / {result.total} ({result.percentage}%)
            </h2>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="btn-creative rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
          >
            Back to Quiz Arena
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {result.review.map((r, i) => (
            <div
              key={r.question_id}
              className={`rounded-2xl border p-4 ${
                r.is_correct
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-rose-200 bg-rose-50/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-slate-700">Q{i + 1}</span>
                <span
                  className={`text-xs font-bold ${
                    r.is_correct ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {r.is_correct ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">{r.stem}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{r.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const current = questions[index];
  const progressPct = Math.round(((index + 1) / questions.length) * 100);

  const handleSubmitDaily = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const payload = questions.map((q) => ({
        question_id: q.id,
        selected_index: typeof answers[q.id] === 'number' ? answers[q.id] : null,
      }));
      const res = await api.submitDailyChallenge(payload);
      setResult({
        score: res.challenge.score,
        total: res.challenge.total_questions,
        percentage: res.challenge.percentage,
        review: res.review,
      });
      await onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit Daily Quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ticket-card overflow-hidden rounded-[28px]">
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-50 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <span className="font-mono text-xs font-bold text-white tabular-nums">
            Daily Quiz ({arena.dailyDate}) · {index + 1} / {questions.length}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-yellow-100 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <p className="text-xs font-bold text-orange-700">{current.topic}</p>
        <h2 className="font-display mt-1.5 text-xl font-bold text-slate-900">{current.stem}</h2>

        <div className="mt-5 space-y-2.5">
          {current.options.map((opt, idx) => {
            const selected = answers[current.id] === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: idx }))}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm transition-colors cursor-pointer ${
                  selected
                    ? 'border-pink-500 bg-rose-50/90 font-semibold text-violet-950 shadow-sm'
                    : 'border-violet-100 bg-white text-slate-800 hover:bg-amber-50/50'
                }`}
              >
                <span
                  className={`font-mono inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                    selected
                      ? 'bg-gradient-to-br from-orange-500 to-pink-500 text-white'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-violet-100 pt-5">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="btn-pastel rounded-2xl px-4 py-2 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          {index < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setIndex((i) => i + 1)}
              className="btn-creative rounded-2xl px-5 py-2 text-sm font-bold cursor-pointer"
            >
              Next Question
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitDaily}
              className="btn-creative rounded-2xl px-5 py-2 text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Finish Daily Quiz'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== GAME 3: SURVIVAL QUIZ ====================
export function SurvivalQuizGame({
  questions,
  onBack,
  onSaved,
}: { questions: ArenaQuestion[] } & GameExitProps) {
  const [deck] = useState<ArenaQuestion[]>(() =>
    [...questions].sort(() => Math.random() - 0.5)
  );
  const [state, setState] = useState(() => createInitialSurvivalState(SURVIVAL_MAX_MISTAKES));
  const [lastOutcome, setLastOutcome] = useState<{ ok: boolean; text: string } | null>(null);
  const savedRef = useRef(false);

  useEffect(() => {
    if (state.status !== 'playing' && !savedRef.current) {
      savedRef.current = true;
      const answered = state.currentIndex;
      const correct = Math.max(0, answered - state.mistakesMade);
      const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
      void api
        .saveGameAttempt({
          game_type: 'survival',
          topic: 'Survival Endurance',
          score: state.score,
          max_score: deck.length * 150,
          accuracy,
          details: {
            survivedAll: state.status === 'won',
            mistakesMade: state.mistakesMade,
            questionsCleared: answered,
          },
        })
        .then(() => onSaved());
    }
  }, [state, deck.length, onSaved]);

  if (state.status !== 'playing') {
    return (
      <div className="surface-notebook surface-organic animate-fade-up p-8 text-center">
        <div
          className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl ${
            state.status === 'won'
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-rose-100 text-rose-700'
          }`}
        >
          <Shield className="h-7 w-7" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900">
          {state.status === 'won' ? 'Survival Complete — Deck Cleared!' : 'Shields Exhausted'}
        </h2>
        <p className="mt-1 text-sm text-slate-600 tabular-nums">
          Cleared {state.currentIndex} of {deck.length} questions · Mistakes: {state.mistakesMade}/
          {SURVIVAL_MAX_MISTAKES}
        </p>
        <p className="font-mono mt-4 text-4xl font-bold text-rose-700 tabular-nums">
          {state.score} pts
        </p>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          Back to Quiz Arena
        </button>
      </div>
    );
  }

  const current = deck[state.currentIndex];
  const handlePick = (optIdx: number) => {
    const isCorrect = optIdx === current.correct_index;
    setLastOutcome(
      isCorrect
        ? { ok: true, text: 'Shield intact! +100 pts' }
        : { ok: false, text: `Missed! Correct was "${current.options[current.correct_index]}".` }
    );
    setState((prev) => stepSurvivalState(prev, isCorrect, deck.length));
  };

  const progressPct = Math.round(((state.currentIndex + 1) / deck.length) * 100);

  return (
    <div className="surface-notebook surface-organic-alt overflow-hidden">
      <div className="bg-gradient-to-r from-rose-500 via-pink-600 to-purple-700 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-100 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit Survival
          </button>
          <div className="flex items-center gap-5">
            <div
              className="flex items-center gap-1.5"
              aria-label={`${state.livesRemaining} lives remaining`}
            >
              {Array.from({ length: SURVIVAL_MAX_MISTAKES }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-5 w-5 transition-transform ${
                    i < state.livesRemaining
                      ? 'fill-rose-200 text-white scale-100'
                      : 'text-white/30 scale-90'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono text-sm font-bold text-amber-100 tabular-nums">
              {state.score} pts
            </span>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-rose-200 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <p className="text-xs font-bold text-rose-700 tabular-nums">
          {current.topic} · Question {state.currentIndex + 1} of {deck.length}
        </p>
        <h2 className="font-display mt-2 text-xl font-bold text-slate-900">{current.stem}</h2>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handlePick(idx)}
              className="group flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50/40 px-4 py-3.5 text-left text-sm font-medium text-slate-800 transition-colors hover:border-rose-400 hover:bg-rose-50 cursor-pointer"
            >
              <span className="font-mono inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-bold text-rose-700 shadow-xs group-hover:bg-rose-600 group-hover:text-white">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{opt}</span>
            </button>
          ))}
        </div>

        {lastOutcome && (
          <p
            className={`mt-4 rounded-2xl px-4 py-2.5 text-xs font-semibold ${
              lastOutcome.ok
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {lastOutcome.text}
          </p>
        )}
      </div>
    </div>
  );
}

// ==================== GAME 4: TOPIC BATTLE ====================
export function TopicBattleGame({
  decks,
  personalBests,
  onBack,
  onSaved,
}: {
  decks: ArenaStateResponse['decks'];
  personalBests: Record<string, number>;
} & GameExitProps) {
  const [selectedTopic, setSelectedTopic] = useState<string>(decks[0]?.topic ?? '');
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const savedRef = useRef(false);

  const activeDeck = decks.find((d) => d.topic === selectedTopic) ?? decks[0];
  const prevBest = personalBests[activeDeck?.topic ?? ''] ?? 0;

  useEffect(() => {
    if (finished && activeDeck && !savedRef.current) {
      savedRef.current = true;
      const total = activeDeck.questions.length;
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      void api
        .saveGameAttempt({
          game_type: 'topic_battle',
          topic: activeDeck.topic,
          score,
          max_score: total * 150,
          accuracy,
          details: { correct: correctCount, total },
        })
        .then(() => onSaved());
    }
  }, [finished, activeDeck, correctCount, score, onSaved]);

  if (!activeDeck) {
    return (
      <div className="surface-notebook surface-organic p-8 text-center">
        <p className="text-sm text-slate-600">Create a quiz first to unlock Topic Battle.</p>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-4 rounded-2xl px-5 py-2 text-sm font-bold cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="surface-notebook surface-organic p-6 sm:p-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Quiz Arena
        </button>
        <p className="font-hand mt-3 text-lg text-emerald-700">
          Duel your own personal best score!
        </p>
        <h2 className="font-display mt-0.5 text-2xl font-bold text-slate-900">
          Topic Battle: Choose Your Study Deck
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Compete against your saved personal best for a focused topic.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {decks.map((d) => {
            const selected = d.topic === selectedTopic;
            const best = personalBests[d.topic] ?? 0;
            return (
              <button
                key={d.quizId}
                type="button"
                onClick={() => setSelectedTopic(d.topic)}
                className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 shadow-sm'
                    : 'border-violet-100 bg-white hover:bg-emerald-50/40'
                }`}
              >
                <p className="font-bold text-slate-900">{d.topic}</p>
                <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
                  {d.questions.length} Questions · Personal Best: {best} pts
                </p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setStarted(true);
            setIndex(0);
            setScore(0);
            setCorrectCount(0);
            setFinished(false);
            savedRef.current = false;
          }}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <Swords className="h-4 w-4" />
          Start Topic Battle
        </button>
      </div>
    );
  }

  if (finished) {
    const newRecord = score > prevBest;
    return (
      <div className="surface-notebook surface-organic animate-fade-up p-8 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Trophy className="h-7 w-7" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900">
          {newRecord ? 'New Personal Best!' : 'Topic Battle Finished'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{activeDeck.topic}</p>
        <p className="font-mono mt-4 text-4xl font-bold text-emerald-700 tabular-nums">
          {score} pts
        </p>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          {correctCount} / {activeDeck.questions.length} correct · Previous best: {prevBest} pts
        </p>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          Back to Quiz Arena
        </button>
      </div>
    );
  }

  const current = activeDeck.questions[index];
  const progressPct = Math.round(((index + 1) / activeDeck.questions.length) * 100);

  const handlePick = (optIdx: number) => {
    const isCorrect = optIdx === current.correct_index;
    if (isCorrect) {
      setScore((s) => s + 150);
      setCorrectCount((c) => c + 1);
    }
    if (index + 1 >= activeDeck.questions.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <div className="surface-notebook surface-organic-alt overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-50 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit Battle
          </button>
          <div className="flex items-center gap-4 font-mono text-xs font-bold tabular-nums">
            <span className="text-emerald-100">Target Best: {prevBest} pts</span>
            <span className="text-white">Score: {score} pts</span>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-emerald-100 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <p className="text-xs font-bold text-emerald-700 tabular-nums">
          {activeDeck.topic} · Round {index + 1} of {activeDeck.questions.length}
        </p>
        <h2 className="font-display mt-2 text-xl font-bold text-slate-900">{current.stem}</h2>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handlePick(idx)}
              className="group flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 px-4 py-3.5 text-left text-sm font-medium text-slate-800 transition-colors hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer"
            >
              <span className="font-mono inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-bold text-emerald-700 shadow-xs group-hover:bg-emerald-600 group-hover:text-white">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{opt}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== GAME 5: FLASHCARD CHALLENGE ====================
export function FlashcardChallengeGame({
  questions,
  onBack,
  onSaved,
}: { questions: ArenaQuestion[] } & GameExitProps) {
  const [cards] = useState(() => questions.slice(0, 10));
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const savedRef = useRef(false);

  const handleRate = (known: boolean) => {
    const card = cards[index];
    const nextMastered = known ? [...masteredIds, card.id] : masteredIds;
    const nextReview = !known ? [...reviewIds, card.id] : reviewIds;
    setMasteredIds(nextMastered);
    setReviewIds(nextReview);
    setRevealed(false);

    if (index + 1 >= cards.length) {
      setFinished(true);
      if (!savedRef.current) {
        savedRef.current = true;
        const pct = calculateFlashcardMastery(nextMastered.length, cards.length);
        void api
          .saveGameAttempt({
            game_type: 'flashcard',
            topic: 'Flashcard Study Deck',
            score: nextMastered.length * 100,
            max_score: cards.length * 100,
            accuracy: pct,
            details: {
              mastered: nextMastered.length,
              needsReview: nextReview.length,
              total: cards.length,
            },
          })
          .then(() => onSaved());
      }
    } else {
      setIndex((i) => i + 1);
    }
  };

  if (cards.length === 0) {
    return (
      <div className="surface-notebook surface-organic p-8 text-center">
        <p className="text-sm text-slate-600">Create a quiz to unlock flashcards.</p>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-4 rounded-2xl px-5 py-2 text-sm font-bold cursor-pointer"
        >
          Back
        </button>
      </div>
    );
  }

  if (finished) {
    const pct = calculateFlashcardMastery(masteredIds.length, cards.length);
    return (
      <div className="ticket-card animate-fade-up rounded-[28px] p-8 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
          <Layers className="h-7 w-7" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900">
          Flashcard Deck Complete
        </h2>
        <div className="mt-6 flex justify-center">
          <CircularProgress percentage={pct} accent="creative" sublabel="Mastery" />
        </div>
        <p className="mt-4 text-sm text-slate-600 tabular-nums">
          Mastered {masteredIds.length} cards · Needs review: {reviewIds.length} cards
        </p>
        <button
          type="button"
          onClick={onBack}
          className="btn-creative mt-6 rounded-2xl px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          Back to Quiz Arena
        </button>
      </div>
    );
  }

  const card = cards[index];
  const progressPct = Math.round(((index + 1) / cards.length) * 100);

  return (
    <div className="surface-notebook surface-organic overflow-hidden">
      <div className="bg-gradient-to-r from-sky-500 via-violet-500 to-fuchsia-500 px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-50 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Exit Flashcards
          </button>
          <span className="font-mono text-xs font-bold text-white tabular-nums">
            Card {index + 1} of {cards.length} · Mastered {masteredIds.length}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-sky-100 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <div className="bg-notebook-dots surface-organic-alt border border-violet-200 bg-gradient-to-br from-sky-50/75 via-white to-fuchsia-50/60 p-6 text-center shadow-sm sm:p-10">
          <p className="text-xs font-bold text-violet-700">{card.topic}</p>
          <h2 className="font-display mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
            {card.stem}
          </h2>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="btn-creative mt-8 inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
              Reveal Answer
            </button>
          ) : (
            <div className="animate-fade-up mt-6 border-t border-violet-100 pt-6 text-left">
              <p className="font-hand text-lg text-emerald-700">Answer from your notes:</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {card.options[card.correct_index]}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{card.explanation}</p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleRate(false)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-bold text-rose-800 transition-colors hover:bg-rose-100 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  Needs Review
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(true)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Got It — Mastered
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
