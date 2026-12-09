import { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarCheck,
  Gamepad2,
  Layers,
  Play,
  Plus,
  Shield,
  Swords,
  Timer,
  Trophy,
} from 'lucide-react';
import { api, ApiError, type ArenaStateResponse } from '../lib/api';
import type { GameType } from '../../shared/types';
import type { ToastItem } from './Toast';
import {
  DailyQuizGame,
  FlashcardChallengeGame,
  SpeedChallengeGame,
  SurvivalQuizGame,
  TopicBattleGame,
} from './arena/GamePlayViews';

interface QuizArenaViewProps {
  onCreateQuiz: () => void;
  onNotify?: (toast: Omit<ToastItem, 'id'>) => void;
}

const GAME_ICON_STYLE: Record<GameType, { icon: typeof Timer; bg: string }> = {
  speed: { icon: Timer, bg: 'bg-orange-100 text-orange-700' },
  daily: { icon: Calendar, bg: 'bg-amber-100 text-amber-800' },
  survival: { icon: Shield, bg: 'bg-rose-100 text-rose-700' },
  topic_battle: { icon: Swords, bg: 'bg-emerald-100 text-emerald-700' },
  flashcard: { icon: Layers, bg: 'bg-violet-100 text-violet-700' },
};

export function QuizArenaView({ onCreateQuiz, onNotify }: QuizArenaViewProps) {
  const [arena, setArena] = useState<ArenaStateResponse | null>(null);
  const [activeGame, setActiveGame] = useState<GameType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadArena = async () => {
    setError(null);
    try {
      const data = await api.getArenaState();
      setArena(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load Quiz Arena.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadArena();
  }, []);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-32 animate-pulse rounded-[28px] bg-rose-100/70" />
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl border border-violet-100 bg-white/80" />
          ))}
        </div>
      </main>
    );
  }

  if (error || !arena) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <p className="font-semibold">Unable to load Quiz Arena</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </main>
    );
  }

  const allQuestions = arena.decks.flatMap((d) => d.questions);

  const handleSavedWithNotify = async () => {
    await loadArena();
    onNotify?.({
      type: 'success',
      title: 'Arena run saved',
      message: 'Your game score and accuracy are now on your profile.',
    });
  };

  if (activeGame) {
    return (
      <main className="animate-fade-up mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {activeGame === 'speed' && (
          <SpeedChallengeGame
            questions={allQuestions}
            onBack={() => setActiveGame(null)}
            onSaved={handleSavedWithNotify}
          />
        )}
        {activeGame === 'daily' && (
          <DailyQuizGame
            arena={arena}
            onBack={() => setActiveGame(null)}
            onSaved={handleSavedWithNotify}
          />
        )}
        {activeGame === 'survival' && (
          <SurvivalQuizGame
            questions={allQuestions}
            onBack={() => setActiveGame(null)}
            onSaved={handleSavedWithNotify}
          />
        )}
        {activeGame === 'topic_battle' && (
          <TopicBattleGame
            decks={arena.decks}
            personalBests={arena.personalBests}
            onBack={() => setActiveGame(null)}
            onSaved={handleSavedWithNotify}
          />
        )}
        {activeGame === 'flashcard' && (
          <FlashcardChallengeGame
            questions={allQuestions}
            onBack={() => setActiveGame(null)}
            onSaved={handleSavedWithNotify}
          />
        )}
      </main>
    );
  }

  const hasQuestions = allQuestions.length > 0;

  return (
    <main className="animate-fade-up mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Arena Header Banner */}
      <section className="surface-organic relative overflow-hidden bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 p-6 text-white shadow-xl shadow-pink-500/20 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-300/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 left-1/3 h-44 w-44 rounded-full bg-emerald-300/20 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="font-hand text-xl text-amber-100">
              Active Recall Playground — Pick your favorite challenge!
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Quiz Arena
            </h1>
            <p className="mt-1 text-sm text-rose-50 tabular-nums">
              Five colourful study games powered by your {arena.decks.length} saved deck(s) and{' '}
              {allQuestions.length} verified questions.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateQuiz}
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-violet-900 shadow-md transition-colors hover:bg-amber-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-pink-600" />
            Add More Notes &amp; Decks
          </button>
        </div>
      </section>

      {!hasQuestions ? (
        <div className="surface-notebook surface-organic mt-8 p-10 text-center">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <h2 className="font-display mt-4 text-xl font-bold text-slate-900">
            Your Study Deck Is Empty
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Create and save at least one quiz from your notes to unlock all five Arena games.
          </p>
          <button
            type="button"
            onClick={onCreateQuiz}
            className="btn-creative mt-5 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
          >
            Create First Quiz
          </button>
        </div>
      ) : (
        <>
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Game 1: Speed Challenge */}
            <article className="surface-notebook surface-organic surface-card-hover flex flex-col overflow-hidden">
              <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-orange-400 via-amber-400 to-rose-500 p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-yellow-200/35 blur-xl"
                />
                <svg
                  viewBox="0 0 180 120"
                  className="relative h-28 w-44 drop-shadow-md"
                  aria-hidden="true"
                >
                  <circle cx="90" cy="64" r="42" fill="#fff7ed" stroke="#ffffff" strokeWidth="4" />
                  <circle cx="90" cy="64" r="33" fill="none" stroke="#fb923c" strokeWidth="3" strokeDasharray="6 5" />
                  <rect x="81" y="12" width="18" height="9" rx="4" fill="#ffffff" />
                  <path d="M90 64 L90 41 M90 64 L109 73" stroke="#ea580c" strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="90" cy="64" r="4.5" fill="#e11d48" />
                  <path d="M36 46 L24 38 M32 66 L18 66 M144 46 L156 38 M148 66 L162 66" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <span className="font-mono absolute bottom-3 right-4 rounded-xl bg-white/25 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  60s Sprint
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2 text-orange-700">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-orange-100">
                      <Timer className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-bold">Fast Timed Recall</span>
                  </div>
                  <h2 className="font-display mt-3 text-xl font-bold text-slate-900">
                    Speed Challenge
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Answer rapid multiple-choice questions before the countdown hits zero. Build
                    consecutive streaks for bonus points.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGame('speed')}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  Play Speed Challenge
                </button>
              </div>
            </article>

            {/* Game 3: Survival Quiz */}
            <article className="surface-notebook surface-organic-alt surface-card-hover flex flex-col overflow-hidden">
              <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-rose-500 via-pink-500 to-purple-700 p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-8 -bottom-8 h-32 w-32 rounded-full bg-pink-200/30 blur-xl"
                />
                <svg
                  viewBox="0 0 180 120"
                  className="relative h-28 w-44 drop-shadow-md"
                  aria-hidden="true"
                >
                  <path
                    d="M90 16 L132 32 V62 C132 88 112 103 90 110 C68 103 48 88 48 62 V32 Z"
                    fill="#fff1f2"
                    stroke="#ffffff"
                    strokeWidth="4"
                  />
                  <path
                    d="M90 27 L121 39 V61 C121 81 106 92 90 98 C74 92 59 81 59 61 V39 Z"
                    fill="#ffe4e6"
                  />
                  <path
                    d="M90 77 C90 77 72 65 72 53 C72 47 77 43 82 43 C86 43 89 45 90 48 C91 45 94 43 98 43 C103 43 108 47 108 53 C108 65 90 77 90 77 Z"
                    fill="#e11d48"
                  />
                </svg>
                <span className="font-mono absolute bottom-3 right-4 rounded-xl bg-white/25 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  3 Shield Lives
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2 text-rose-700">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-rose-100">
                      <Shield className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-bold">Endurance Mode</span>
                  </div>
                  <h2 className="font-display mt-3 text-xl font-bold text-slate-900">
                    Survival Quiz
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Every mistake breaks one shield. Clear your entire study pool before running
                    out of lives.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGame('survival')}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-purple-600 py-2.5 text-sm font-bold text-white shadow-md shadow-rose-500/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  Play Survival Quiz
                </button>
              </div>
            </article>

            {/* Game 5: Flashcard Challenge */}
            <article className="surface-notebook surface-organic surface-card-hover flex flex-col overflow-hidden">
              <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-sky-400 via-violet-500 to-fuchsia-500 p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 top-2 h-28 w-28 rounded-full bg-cyan-200/35 blur-xl"
                />
                <svg
                  viewBox="0 0 180 120"
                  className="relative h-28 w-44 drop-shadow-md"
                  aria-hidden="true"
                >
                  <rect x="42" y="24" width="98" height="66" rx="14" transform="rotate(-7 90 60)" fill="#f5f3ff" stroke="#ddd6fe" strokeWidth="2.5" />
                  <rect x="46" y="28" width="98" height="66" rx="14" transform="rotate(4 90 60)" fill="#ecfeff" stroke="#a5f3fc" strokeWidth="2.5" />
                  <rect x="42" y="28" width="98" height="66" rx="14" fill="#ffffff" stroke="#ffffff" strokeWidth="2" />
                  <rect x="54" y="42" width="44" height="7" rx="3.5" fill="#8b5cf6" />
                  <rect x="54" y="56" width="72" height="6" rx="3" fill="#e9d5ff" />
                  <rect x="54" y="68" width="58" height="6" rx="3" fill="#fbcfe8" />
                  <circle cx="122" cy="45" r="7" fill="#34d399" />
                </svg>
                <span className="font-mono absolute bottom-3 right-4 rounded-xl bg-white/25 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  Flip &amp; Rate
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2 text-violet-700">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100">
                      <Layers className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-bold">Active Recall Deck</span>
                  </div>
                  <h2 className="font-display mt-3 text-xl font-bold text-slate-900">
                    Flashcard Challenge
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Inspect each prompt, reveal the verified answer and explanation, and self-rate
                    your mastery.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGame('flashcard')}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 via-violet-500 to-fuchsia-500 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-500/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  Open Flashcards
                </button>
              </div>
            </article>

            {/* Game 2: Daily Quiz (Ticket-Style Card) */}
            <article className="ticket-card surface-card-hover flex flex-col justify-between overflow-hidden rounded-[26px]">
              <div className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 px-6 py-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {arena.todayChallenge ? (
                      <CalendarCheck className="h-4 w-4 text-emerald-100" />
                    ) : (
                      <Calendar className="h-4 w-4 text-amber-50" />
                    )}
                    <span className="font-mono text-xs font-bold tabular-nums">
                      {arena.dailyDate}
                    </span>
                  </div>
                  <span className="rounded-lg bg-white/25 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {arena.todayChallenge ? 'Completed Today' : 'Available Today'}
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="font-hand text-lg text-amber-700">Daily habit ticket</p>
                  <h2 className="font-display text-xl font-bold text-slate-900">Daily Quiz</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    A deterministic 5-question daily practice set. Results save once per calendar
                    day to track consistency.
                  </p>
                  {arena.todayChallenge && (
                    <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-mono text-xs font-bold text-emerald-800 tabular-nums">
                      Today’s Score: {arena.todayChallenge.score}/
                      {arena.todayChallenge.total_questions} ({arena.todayChallenge.percentage}%)
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveGame('daily')}
                  className="btn-creative mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-bold cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  {arena.todayChallenge ? 'View Today’s Result' : 'Start Daily Quiz'}
                </button>
              </div>
            </article>

            {/* Game 4: Topic Battle */}
            <article className="surface-notebook surface-organic-alt surface-card-hover flex flex-col justify-between overflow-hidden md:col-span-2">
              <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 px-6 py-4 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Swords className="h-4 w-4 text-amber-200" />
                    <span className="text-xs font-bold tabular-nums">
                      {arena.decks.length} Saved Topics Ready
                    </span>
                  </div>
                  <span className="font-mono rounded-lg bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                    Personal Best Duel
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="font-hand text-lg text-emerald-700">
                    Pick a subject &amp; beat your personal high score!
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900">Topic Battle</h2>
                  <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                    Select any saved quiz deck from your course notes, answer high-stakes rounds,
                    and set a new saved personal best score for that topic.
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {arena.decks.slice(0, 3).map((d) => (
                      <div
                        key={d.quizId}
                        className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-white px-3.5 py-2.5"
                      >
                        <p className="truncate text-xs font-bold text-slate-900">{d.topic}</p>
                        <p className="font-mono mt-0.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                          Best: {arena.personalBests[d.topic] ?? 0} pts
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-violet-100 pt-4">
                  <p className="text-xs text-slate-600 tabular-nums">
                    Personal bests tracked per topic in database
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveGame('topic_battle')}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <Swords className="h-4 w-4" />
                    Choose Topic &amp; Battle
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* Saved Game History */}
          <section className="surface-notebook surface-organic mt-8 p-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Recent Arena Sessions
                </h2>
                <p className="font-hand text-base text-violet-700">
                  Every game run saved automatically to your profile
                </p>
              </div>
            </div>
            <div className="mt-4 divide-y divide-violet-100/70">
              {arena.gameAttempts.length === 0 ? (
                <p className="py-4 text-sm text-slate-500">
                  Play any game above to record your first saved Arena score.
                </p>
              ) : (
                arena.gameAttempts.slice(0, 8).map((ga) => {
                  const style = GAME_ICON_STYLE[ga.game_type] ?? GAME_ICON_STYLE.speed;
                  const GameIcon = style.icon;
                  return (
                    <div
                      key={ga.id}
                      className="-mx-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-2 py-3 transition-colors hover:bg-rose-50/50"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.bg}`}
                        >
                          <GameIcon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{ga.topic}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {ga.game_type.replace('_', ' ')} · Accuracy {ga.accuracy}% ·{' '}
                            {new Date(ga.played_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-pink-700 tabular-nums">
                        {ga.score} pts
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
