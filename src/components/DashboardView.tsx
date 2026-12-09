import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BookOpen,
  Gamepad2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { DashboardResponse, QuizRecord, UserProfile } from '../../shared/types';
import type { ToastItem } from './Toast';
import { CircularProgress } from './ui/CircularProgress';

interface DashboardViewProps {
  user: UserProfile;
  mode: 'dashboard' | 'quizzes';
  onCreateQuiz: () => void;
  onOpenArena: () => void;
  onStartQuiz: (quizId: string) => void;
  onViewAttemptResults: (attemptId: string) => void;
  onViewAttemptReview: (attemptId: string) => void;
  onNotify?: (toast: Omit<ToastItem, 'id'>) => void;
}

export function DashboardView({
  user,
  mode,
  onCreateQuiz,
  onOpenArena,
  onStartQuiz,
  onViewAttemptResults,
  onViewAttemptReview,
  onNotify,
}: DashboardViewProps) {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [allQuizzes, setAllQuizzes] = useState<QuizRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, listRes] = await Promise.all([api.dashboard(), api.listQuizzes()]);
      setData(dash);
      setAllQuizzes(listRes.quizzes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [mode]);

  const handleDeleteQuiz = async (quizId: string, topic: string) => {
    setDeletingId(quizId);
    try {
      await api.deleteQuiz(quizId);
      onNotify?.({
        type: 'info',
        title: 'Quiz removed',
        message: `"${topic}" was deleted from your library.`,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete quiz.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-6">
          <div className="h-32 animate-pulse rounded-[28px] bg-rose-100/70" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-3xl border border-violet-100 bg-white/80" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-3xl border border-violet-100 bg-white/80" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <p className="font-semibold">Unable to load dashboard</p>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={loadData}
            className="btn-creative mt-4 rounded-2xl px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  const filteredQuizzes = allQuizzes.filter((q) =>
    q.topic.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  if (mode === 'quizzes') {
    return (
      <main className="animate-fade-up mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="surface-organic flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 p-6 text-white shadow-xl shadow-pink-500/20 sm:p-8">
          <div>
            <p className="font-hand text-xl text-amber-100">
              Keep practising, you&apos;re getting better!
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
              My Saved Quizzes
            </h1>
            <p className="mt-1 text-sm text-rose-50">
              Every quiz generated from your notes is stored persistently in your library.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateQuiz}
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-violet-900 shadow-md transition-all hover:bg-amber-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-pink-600" />
            Create Quiz
          </button>
        </div>

        <div className="relative mt-6 max-w-md">
          <label htmlFor="quiz-search" className="sr-only">
            Search quizzes by topic
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-pink-500" />
          <input
            id="quiz-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter saved quizzes by topic..."
            className="w-full rounded-2xl border border-violet-200 bg-white/95 py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-sm transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
          />
        </div>

        {filteredQuizzes.length === 0 ? (
          <div className="surface-notebook surface-organic mt-8 p-10 text-center">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <BookOpen className="h-7 w-7" />
            </div>
            <h2 className="font-display mt-4 text-lg font-bold text-slate-900">
              {allQuizzes.length === 0 ? 'No saved quizzes yet' : 'No quizzes match your filter'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {allQuizzes.length === 0
                ? 'Paste your course notes to generate your first AI-grounded practice quiz.'
                : 'Try clearing the search input or create a new quiz.'}
            </p>
            <button
              type="button"
              onClick={onCreateQuiz}
              className="btn-creative mt-5 rounded-2xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Create First Quiz
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredQuizzes.map((quiz, idx) => {
              const latest = quiz.latest_percentage;
              const toneList = [
                'from-rose-50/80 via-white to-amber-50/70',
                'from-emerald-50/80 via-white to-cyan-50/70',
                'from-violet-50/80 via-white to-pink-50/70',
              ];
              const tone = toneList[idx % toneList.length];
              return (
                <div
                  key={quiz.id}
                  className={`surface-notebook surface-card-hover ${
                    idx % 2 === 0 ? 'surface-organic' : 'surface-organic-alt'
                  } flex flex-col justify-between bg-gradient-to-br p-6 ${tone}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-pink-600 shadow-xs">
                        <BookOpen className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs font-bold text-violet-700 tabular-nums">
                        {quiz.difficulty}
                      </span>
                    </div>
                    <h2 className="font-display mt-4 text-lg font-bold text-slate-900">
                      {quiz.topic}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-slate-500 tabular-nums">
                      {quiz.question_count} Questions ·{' '}
                      {latest !== null && latest !== undefined
                        ? `Latest ${latest}%`
                        : 'Not attempted yet'}
                    </p>
                    {latest !== null && latest !== undefined && (
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-violet-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600"
                          style={{ width: `${Math.max(4, latest)}%` }}
                        />
                      </div>
                    )}
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {quiz.source_text}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-dashed border-violet-200 pt-4">
                    <button
                      type="button"
                      onClick={() => onStartQuiz(quiz.id)}
                      className="btn-creative inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {quiz.attempt_count && quiz.attempt_count > 0 ? 'Retry Quiz' : 'Start Quiz'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === quiz.id}
                      onClick={() => handleDeleteQuiz(quiz.id, quiz.topic)}
                      aria-label={`Delete quiz ${quiz.topic}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="animate-fade-up mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Colourful Greeting Banner */}
      <section className="surface-organic relative overflow-hidden bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 p-6 text-white shadow-xl shadow-pink-500/20 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-300/25 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="font-hand text-2xl text-amber-100">
              Let&apos;s learn something new today!
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-sm text-rose-50">
              {user.studyGoal || 'General Course Mastery'} · Live study records from your
              notebook
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenArena}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gamepad2 className="h-4 w-4 text-amber-200" />
              Quiz Arena
            </button>
            <button
              type="button"
              onClick={onCreateQuiz}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-sm font-bold text-violet-900 shadow-md transition-all hover:bg-amber-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-pink-600" />
              Quick Create Quiz
            </button>
          </div>
        </div>
      </section>

      {/* 4-column Creative Organic KPI Strip */}
      <section
        aria-label="Learning metrics"
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="surface-notebook surface-organic surface-card-hover bg-gradient-to-br from-rose-50/90 via-white to-orange-50/75 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-600">Total Quizzes Created</p>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="font-mono mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {data.stats.totalQuizzes}
          </p>
          <p className="font-hand mt-1 text-base text-rose-700">Saved study decks</p>
        </div>

        <div className="surface-notebook surface-organic-alt surface-card-hover bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/75 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-600">Total Quiz Attempts</p>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Target className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="font-mono mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {data.stats.totalAttempts}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-800 tabular-nums">
            {data.stats.gamesPlayed} arena sessions logged
          </p>
        </div>

        <div className="surface-notebook surface-organic surface-card-hover bg-gradient-to-br from-violet-50/90 via-white to-fuchsia-50/75 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-600">Average Score</p>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <TrendingUp className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="font-mono mt-3 text-3xl font-bold text-violet-700 tabular-nums">
            {data.stats.averageScore}%
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600 tabular-nums">
            Best score: {data.stats.bestScore}%
          </p>
        </div>

        <div className="surface-notebook surface-organic-alt surface-card-hover flex items-center justify-between gap-3 bg-gradient-to-br from-amber-50/90 via-white to-rose-50/70 p-5">
          <div>
            <p className="text-xs font-bold text-slate-600">Learning Progress</p>
            <p className="font-hand mt-1 text-lg text-orange-700">Mastery index</p>
            <p className="mt-1 text-xs text-slate-500">Deck coverage & accuracy</p>
          </div>
          <CircularProgress
            percentage={data.stats.learningProgress}
            size={84}
            strokeWidth={8}
            accent="creative"
          />
        </div>
      </section>

      {/* Activity Chart & Ticket Milestones */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="surface-notebook surface-organic p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Learning Activity</h2>
              <p className="font-hand text-base text-violet-700">
                Your accuracy trend across recorded study days
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-pink-600 tabular-nums">
              {data.activitySeries.length} active day(s)
            </span>
          </div>

          <div className="bg-notebook-lines mt-5 h-64 w-full rounded-2xl border border-violet-100 bg-amber-50/25 p-3">
            {data.activitySeries.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-violet-200 bg-white/80 p-6 text-center">
                <p className="text-sm font-semibold text-slate-700">No attempt history yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Complete your first quiz to plot your score progression over time.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.activitySeries}
                  margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.34} />
                      <stop offset="60%" stopColor="#8b5cf6" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="scoreStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#f97316" />
                      <stop offset="50%" stopColor="#ec4899" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e9d5ff" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    formatter={(value) => [`${value ?? 0}%`, 'Avg Score']}
                    contentStyle={{
                      backgroundColor: '#2e1065',
                      color: '#ffffff',
                      borderRadius: '14px',
                      borderColor: '#a855f7',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fde68a' }}
                    labelStyle={{ color: '#fbcfe8', fontWeight: 600 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="avgScore"
                    stroke="url(#scoreStroke)"
                    strokeWidth={3}
                    fill="url(#scoreFill)"
                    isAnimationActive={false}
                    dot={{ r: 4.5, fill: '#ec4899', stroke: '#ffffff', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#f97316', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="surface-notebook surface-organic-alt p-6 lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Earned Milestones</h2>
              <p className="font-hand text-base text-pink-600">Stickers earned from practice</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {data.achievements.length === 0 ? (
              <p className="ticket-card rounded-2xl p-4 text-sm text-slate-600">
                Complete a quiz or Arena game to unlock your first milestone.
              </p>
            ) : (
              data.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="ticket-card flex items-start gap-2.5 rounded-2xl p-3.5 transition-transform hover:-translate-y-0.5"
                >
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                  <div>
                    <p className="text-sm font-bold text-violet-950">{ach.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{ach.description}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Recent Quizzes & Recent Attempts */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Quizzes */}
        <div className="surface-notebook surface-organic p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Recent Quizzes</h2>
              <p className="font-hand text-base text-emerald-700">Jump back into your decks</p>
            </div>
            <button
              type="button"
              onClick={onCreateQuiz}
              className="text-xs font-bold text-pink-600 hover:text-violet-700 hover:underline cursor-pointer"
            >
              + New Quiz
            </button>
          </div>

          <div className="mt-4 divide-y divide-dashed divide-violet-200/80">
            {data.recentQuizzes.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-600">No quizzes created yet.</p>
                <button
                  type="button"
                  onClick={onCreateQuiz}
                  className="btn-creative mt-3 rounded-2xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Create Quiz From Notes
                </button>
              </div>
            ) : (
              data.recentQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="-mx-2 flex items-center justify-between gap-4 rounded-2xl px-2 py-3.5 transition-colors hover:bg-rose-50/55"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{quiz.topic}</p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {quiz.difficulty} · {quiz.question_count} Questions
                      {quiz.latest_percentage !== null && quiz.latest_percentage !== undefined
                        ? ` · Last ${quiz.latest_percentage}%`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartQuiz(quiz.id)}
                    className="btn-creative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {quiz.attempt_count && quiz.attempt_count > 0 ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Start
                      </>
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Attempts */}
        <div className="surface-notebook surface-organic-alt p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Recent Attempts</h2>
            <p className="font-hand text-base text-orange-600">Inspect scores & explanations</p>
          </div>

          <div className="mt-4 divide-y divide-dashed divide-violet-200/80">
            {data.recentAttempts.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-600">
                  Submit a quiz attempt to view scores and mistake explanations.
                </p>
              </div>
            ) : (
              data.recentAttempts.map((att) => (
                <div
                  key={att.attempt_id}
                  className="-mx-2 flex items-center justify-between gap-4 rounded-2xl px-2 py-3.5 transition-colors hover:bg-violet-50/55"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{att.topic}</p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      Score {att.correct_count}/{att.total_questions} ({att.percentage}%) ·{' '}
                      {new Date(att.submitted_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewAttemptResults(att.attempt_id)}
                      className="btn-pastel rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Results
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewAttemptReview(att.attempt_id)}
                      className="rounded-xl bg-gradient-to-r from-violet-100 to-pink-100 px-3 py-1.5 text-xs font-bold text-violet-900 transition-colors hover:from-violet-200 hover:to-pink-200 whitespace-nowrap cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
