import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Clock,
  HelpCircle,
  Home,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { AttemptResultSummary } from '../../shared/types';
import { CircularProgress } from './ui/CircularProgress';

interface ResultsViewProps {
  attemptId: string;
  onReviewMistakes: (attemptId: string) => void;
  onRetryQuiz: (quizId: string) => void;
  onCreateAnother: () => void;
  onReturnDashboard: () => void;
}

export function ResultsView({
  attemptId,
  onReviewMistakes,
  onRetryQuiz,
  onCreateAnother,
  onReturnDashboard,
}: ResultsViewProps) {
  const [summary, setSummary] = useState<AttemptResultSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getAttemptResults(attemptId)
      .then((res) => {
        if (active) setSummary(res.summary);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to load attempt results.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="h-80 animate-pulse rounded-3xl border border-violet-100 bg-white/80" />
      </main>
    );
  }

  if (error || !summary) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <p className="font-semibold">Unable to load results</p>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={onReturnDashboard}
            className="btn-creative mt-4 rounded-2xl px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </main>
    );
  }

  const gradeTier =
    summary.percentage >= 85
      ? 'High Mastery'
      : summary.percentage >= 65
        ? 'Developing Mastery'
        : 'Needs Review';

  const encouragingNote =
    summary.percentage >= 85
      ? 'High Mastery — you really know this material!'
      : summary.percentage >= 65
        ? 'Great momentum — review any slips to lock it in!'
        : 'Mistakes help you grow — check the explanations below!';

  const ringAccent =
    summary.percentage >= 85 ? 'emerald' : summary.percentage >= 65 ? 'creative' : 'amber';

  const total = Math.max(1, summary.total_questions);
  const correctPct = Math.round((summary.correct_count / total) * 100);
  const incorrectPct = Math.round((summary.incorrect_count / total) * 100);
  const unansweredPct = Math.max(0, 100 - correctPct - incorrectPct);

  return (
    <main className="animate-fade-up mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <section className="ticket-card overflow-hidden rounded-[28px]">
        {/* Top Result Summary Banner */}
        <div className="flex flex-col items-start justify-between gap-8 border-b border-dashed border-violet-200 bg-gradient-to-br from-rose-50/80 via-amber-50/50 to-violet-50/80 p-6 md:flex-row md:items-center sm:p-10">
          <div className="min-w-0 flex-1">
            <p className="font-hand text-xl text-pink-700">{encouragingNote}</p>
            <p className="mt-1 text-xs font-bold text-violet-700">
              Quiz Results · {summary.difficulty} · {gradeTier}
            </p>
            <h1 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {summary.topic}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {summary.performance_summary}
            </p>

            {/* Stacked Visual Proportion Bar */}
            <div className="mt-5">
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/90 p-0.5 shadow-inner">
                {correctPct > 0 && (
                  <div
                    className="rounded-l-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${correctPct}%` }}
                  />
                )}
                {incorrectPct > 0 && (
                  <div
                    className="bg-rose-500 transition-all duration-500"
                    style={{ width: `${incorrectPct}%` }}
                  />
                )}
                {unansweredPct > 0 && (
                  <div
                    className="rounded-r-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${unansweredPct}%` }}
                  />
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 tabular-nums">
                <span className="text-emerald-800">Correct {correctPct}%</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-800">Incorrect {incorrectPct}%</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-800">Unanswered {unansweredPct}%</span>
              </div>
            </div>
          </div>

          <div className="surface-organic flex shrink-0 flex-col items-center self-center border border-violet-100 bg-white/95 px-7 py-5 shadow-lg shadow-pink-500/10 md:self-auto">
            <CircularProgress
              percentage={summary.percentage}
              accent={ringAccent}
              sublabel={`${summary.score} / ${summary.total_questions} correct`}
            />
          </div>
        </div>

        {/* Breakdown Grid */}
        <div className="bg-white/75 p-6 sm:p-10">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="surface-organic border border-violet-200 bg-violet-50/70 p-4">
              <p className="text-xs font-semibold text-violet-800">Total Questions</p>
              <p className="font-mono mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {summary.total_questions}
              </p>
            </div>
            <div className="surface-organic-alt border border-emerald-200 bg-emerald-50/80 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Correct</span>
              </div>
              <p className="font-mono mt-1.5 text-2xl font-bold text-emerald-900 tabular-nums">
                {summary.correct_count}
              </p>
            </div>
            <div className="surface-organic border border-rose-200 bg-rose-50/80 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                <XCircle className="h-3.5 w-3.5" />
                <span>Incorrect</span>
              </div>
              <p className="font-mono mt-1.5 text-2xl font-bold text-rose-900 tabular-nums">
                {summary.incorrect_count}
              </p>
            </div>
            <div className="surface-organic-alt border border-amber-200 bg-amber-50/80 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Unanswered</span>
              </div>
              <p className="font-mono mt-1.5 text-2xl font-bold text-amber-900 tabular-nums">
                {summary.unanswered_count}
              </p>
            </div>
            <div className="surface-organic col-span-2 border border-pink-200 bg-rose-50/50 p-4 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-pink-800">
                <Clock className="h-3.5 w-3.5 text-pink-600" />
                <span>Time Taken</span>
              </div>
              <p className="font-mono mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {summary.time_taken !== null ? `${summary.time_taken}s` : 'Untimed'}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-violet-100 pt-6">
            <button
              type="button"
              onClick={() => onReviewMistakes(summary.attempt_id)}
              className="btn-creative inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold cursor-pointer"
            >
              <BookOpenCheck className="h-4 w-4" />
              Review Mistakes
            </button>
            <button
              type="button"
              onClick={() => onRetryQuiz(summary.quiz_id)}
              className="btn-pastel inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Retry Quiz
            </button>
            <button
              type="button"
              onClick={onCreateAnother}
              className="btn-pastel inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Another Quiz
            </button>
            <button
              type="button"
              onClick={onReturnDashboard}
              className="inline-flex items-center gap-2 rounded-2xl border border-violet-100 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-violet-50 hover:text-violet-900 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              Return to Dashboard
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
