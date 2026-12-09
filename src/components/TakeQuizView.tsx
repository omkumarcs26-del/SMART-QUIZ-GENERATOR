import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Send, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { QuizDetailResponse } from '../../shared/types';

interface TakeQuizViewProps {
  quizId: string;
  onAttemptSubmitted: (attemptId: string) => void;
  onExit: () => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TakeQuizView({ quizId, onAttemptSubmitted, onExit }: TakeQuizViewProps) {
  const [quizData, setQuizData] = useState<QuizDetailResponse | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const submissionTokenRef = useRef<string>(
    `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setSelectedMap({});
    setCurrentIndex(0);
    setElapsedSec(0);
    submissionTokenRef.current = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    api
      .getQuiz(quizId)
      .then((res) => {
        if (active) setQuizData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to load quiz.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [quizId]);

  useEffect(() => {
    if (!quizData || !timerEnabled || submitting) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [quizData, timerEnabled, submitting]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="h-80 animate-pulse rounded-3xl border border-violet-100 bg-white/80" />
      </main>
    );
  }

  if (error || !quizData || quizData.questions.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <p className="font-semibold">Unable to start quiz</p>
          <p className="mt-1 text-sm">{error || 'Quiz contains no questions.'}</p>
          <button
            type="button"
            onClick={onExit}
            className="btn-creative mt-4 rounded-2xl px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  const questions = quizData.questions;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(selectedMap).length;
  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  const handleSelectOption = (optionIdx: number) => {
    setSelectedMap((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIdx,
    }));
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const answers = questions.map((q) => ({
        question_id: q.id,
        selected_index: typeof selectedMap[q.id] === 'number' ? selectedMap[q.id] : null,
      }));
      const res = await api.submitAttempt(quizId, {
        answers,
        time_taken: timerEnabled ? elapsedSec : null,
        submission_token: submissionTokenRef.current,
      });
      setConfirmOpen(false);
      onAttemptSubmitted(res.attempt.attempt_id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Submission failed.');
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <main className="animate-fade-up mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Header & Controls */}
      <div className="surface-notebook surface-organic flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <p className="text-xs font-bold text-pink-700 tabular-nums">
            {quizData.quiz.difficulty} · {questions.length} Questions
          </p>
          <h1 className="font-display mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {quizData.quiz.topic}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTimerEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold tabular-nums transition-colors cursor-pointer ${
              timerEnabled
                ? 'bg-gradient-to-r from-violet-700 to-pink-600 text-white shadow-sm'
                : 'border border-violet-200 bg-white text-slate-700 hover:bg-violet-50'
            }`}
          >
            <Clock className={`h-4 w-4 ${timerEnabled ? 'text-amber-200' : 'text-violet-600'}`} />
            {timerEnabled ? `Timer: ${formatSeconds(elapsedSec)}` : 'Timer Off'}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="btn-pastel rounded-2xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            Exit
          </button>
        </div>
      </div>

      {/* Rainbow Progress Bar */}
      <div className="mt-5 px-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700 tabular-nums">
          <span>
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span className="font-hand text-base text-violet-800">
            Take your time — trust what you studied!
          </span>
          <span className="text-pink-700">
            {answeredCount} of {questions.length} answered
          </span>
        </div>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-violet-100/90 p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-400 via-pink-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <section
        key={currentQuestion.id}
        className="surface-notebook surface-organic-alt animate-fade-up mt-5 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
          <span className="font-mono rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700 tabular-nums">
            Prompt {currentIndex + 1}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Answers verified after submission
          </span>
        </div>

        <h2 className="font-display mt-3.5 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
          {currentQuestion.stem}
        </h2>

        <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedMap[currentQuestion.id] === idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectOption(idx)}
                className={`group flex w-full items-center justify-between gap-4 rounded-2xl border px-4 py-4 text-left text-sm transition-transform duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-pink-500 bg-gradient-to-r from-rose-50 via-pink-50 to-violet-50 font-semibold text-violet-950 shadow-md shadow-pink-500/12 scale-[1.005]'
                    : 'border-violet-100 bg-white/95 text-slate-800 hover:border-pink-300 hover:bg-rose-50/40'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`font-mono inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold shrink-0 ${
                      isSelected
                        ? 'bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm'
                        : 'bg-violet-50 text-violet-700 group-hover:bg-pink-100 group-hover:text-pink-800'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </div>
                {isSelected && <CheckCircle2 className="h-5 w-5 text-pink-600 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Navigation Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-violet-100 pt-6">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="btn-pastel inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {questions.map((q, idx) => {
              const answered = typeof selectedMap[q.id] === 'number';
              const active = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Go to question ${idx + 1}`}
                  onClick={() => setCurrentIndex(idx)}
                  className={`font-mono h-8 w-8 rounded-xl text-xs font-bold tabular-nums transition-transform cursor-pointer ${
                    active
                      ? 'bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm'
                      : answered
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-violet-50 text-slate-600 hover:bg-rose-50'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
              className="btn-creative inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="btn-creative inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Submit Quiz
            </button>
          )}
        </div>
      </section>

      {/* Submit Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-violet-950/60 p-4 backdrop-blur-sm"
        >
          <div className="surface-notebook surface-organic animate-fade-up w-full max-w-md bg-white p-6 shadow-2xl sm:p-7">
            <h2 id="submit-confirm-title" className="font-display text-xl font-bold text-slate-900">
              Submit your quiz?
            </h2>
            <p className="mt-2 text-sm text-slate-600 tabular-nums">
              You have answered{' '}
              <span className="font-bold text-pink-700">{answeredCount}</span> out of{' '}
              <span className="font-bold text-slate-900">{questions.length}</span> questions.
              {answeredCount < questions.length
                ? ` ${questions.length - answeredCount} question(s) are currently unanswered.`
                : ' All questions are answered.'}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="btn-pastel rounded-2xl px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                Review Answers
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="btn-creative rounded-2xl px-5 py-2 text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Grading...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
