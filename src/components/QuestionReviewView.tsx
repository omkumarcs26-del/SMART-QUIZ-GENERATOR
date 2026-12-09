import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Quote,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { AttemptReviewResponse } from '../../shared/types';

interface QuestionReviewViewProps {
  attemptId: string;
  onBackToResults: (attemptId: string) => void;
  onRetryQuiz: (quizId: string) => void;
}

export function QuestionReviewView({
  attemptId,
  onBackToResults,
  onRetryQuiz,
}: QuestionReviewViewProps) {
  const [review, setReview] = useState<AttemptReviewResponse | null>(null);
  const [filter, setFilter] = useState<'all' | 'mistakes'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getAttemptReview(attemptId)
      .then((res) => {
        if (active) setReview(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to load question review.');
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

  if (error || !review) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <p className="font-semibold">Unable to load review</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </main>
    );
  }

  const items =
    filter === 'mistakes'
      ? review.items.filter((item) => !item.is_correct)
      : review.items;

  return (
    <main className="animate-fade-up mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="surface-notebook surface-organic flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <button
            type="button"
            onClick={() => onBackToResults(attemptId)}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-pink-700 hover:text-violet-700 hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Results
          </button>
          <p className="font-hand mt-1.5 text-lg text-violet-700">
            Annotated Study Notebook · See why each answer works
          </p>
          <h1 className="font-display mt-0.5 text-2xl font-bold text-slate-900 sm:text-3xl">
            Question Review: {review.summary.topic}
          </h1>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Score {review.summary.correct_count}/{review.summary.total_questions} (
            {review.summary.percentage}%) · {review.summary.incorrect_count} incorrect ·{' '}
            {review.summary.unanswered_count} unanswered
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRetryQuiz(review.summary.quiz_id)}
          className="btn-creative inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Retry Quiz
        </button>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 inline-flex items-center gap-1.5 rounded-2xl border border-violet-200 bg-white/90 p-1.5 shadow-sm">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-transform cursor-pointer ${
            filter === 'all'
              ? 'bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm'
              : 'text-slate-700 hover:text-violet-900'
          }`}
        >
          All Questions ({review.items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('mistakes')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-transform cursor-pointer ${
            filter === 'mistakes'
              ? 'bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm'
              : 'text-slate-700 hover:text-violet-900'
          }`}
        >
          Mistakes &amp; Unanswered ({review.items.filter((i) => !i.is_correct).length})
        </button>
      </div>

      {items.length === 0 ? (
        <div className="surface-organic mt-6 border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-10 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="font-display mt-3 text-xl font-bold text-emerald-950">Zero Mistakes!</h2>
          <p className="mt-1 text-sm text-emerald-800">
            You answered every question correctly on this attempt.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {items.map((item, idx) => {
            const cardBorder =
              item.status === 'correct'
                ? 'border-emerald-200/90'
                : item.status === 'incorrect'
                  ? 'border-rose-200/90'
                  : 'border-amber-200/90';

            return (
              <article
                key={item.question_id}
                className={`surface-notebook p-6 sm:p-7 ${
                  idx % 2 === 0 ? 'surface-organic' : 'surface-organic-alt'
                } ${cardBorder}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700 tabular-nums">
                    Question {item.order}
                  </span>
                  {item.status === 'correct' && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Correct
                    </span>
                  )}
                  {item.status === 'incorrect' && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                      <XCircle className="h-4 w-4" />
                      Incorrect
                    </span>
                  )}
                  {item.status === 'unanswered' && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                      <HelpCircle className="h-4 w-4" />
                      Unanswered
                    </span>
                  )}
                </div>

                <h2 className="font-display mt-3 text-lg font-bold text-slate-900">{item.stem}</h2>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {item.options.map((opt, oIdx) => {
                    const isCorrectOpt = oIdx === item.correct_index;
                    const isSelectedOpt = oIdx === item.selected_index;
                    let style = 'border-violet-100 bg-white/80 text-slate-700';
                    let marker = '';

                    if (isCorrectOpt) {
                      style = 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold';
                      marker = 'Correct Answer';
                    } else if (isSelectedOpt) {
                      style = 'border-rose-300 bg-rose-50 text-rose-900 font-medium';
                      marker = 'Your Answer';
                    }

                    return (
                      <div
                        key={oIdx}
                        className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-sm ${style}`}
                      >
                        <span>
                          <span className="font-mono mr-2 font-bold">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          {opt}
                        </span>
                        {marker && <span className="text-[11px] font-bold shrink-0">{marker}</span>}
                      </div>
                    );
                  })}
                </div>

                <div className="bg-notebook-lines mt-4 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/75 via-white to-rose-50/40 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-900">
                    <Lightbulb className="h-4 w-4 text-amber-600" />
                    <span className="font-hand text-lg text-violet-900">
                      Study Note · Why this works:
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">{item.explanation}</p>
                  {item.source_excerpt && (
                    <div className="mt-3 flex items-start gap-2 border-t border-amber-200/70 pt-2.5 text-xs text-slate-700">
                      <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pink-600" />
                      <span>From your study notes: &ldquo;{item.source_excerpt}&rdquo;</span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
