import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eraser,
  FileText,
  Loader2,
  Play,
  Quote,
  Save,
  Sparkles,
} from 'lucide-react';
import { api, ApiError, type GeneratedQuizPreview } from '../lib/api';
import {
  ALLOWED_DIFFICULTIES,
  ALLOWED_QUESTION_COUNTS,
  MAX_NOTES_LENGTH,
  validateQuizGenerationInput,
} from '../../shared/quizValidation';
import type { Difficulty, QuestionCount } from '../../shared/types';
import type { ToastItem } from './Toast';

interface CreateQuizViewProps {
  onQuizSaved: (quizId: string, startImmediately: boolean) => void;
  onCancel: () => void;
  onNotify?: (toast: Omit<ToastItem, 'id'>) => void;
}

const SAMPLE_CS_NOTES = `A binary search tree (BST) is a node-based binary tree data structure where each node stores a key greater than all keys in its left subtree and less than all keys in its right subtree. Because of this ordering property, searching, insertion, and deletion run in O(h) time, where h is the height of the tree. For a balanced BST such as an AVL tree or Red-Black tree, the height h is O(log n), guaranteeing logarithmic search performance. However, inserting already sorted keys into an unbalanced BST produces a skewed tree of height O(n), degrading search to linear time. An inorder traversal of any valid BST visits all node keys in non-decreasing sorted order.`;

export function CreateQuizView({ onQuizSaved, onCancel, onNotify }: CreateQuizViewProps) {
  const [topic, setTopic] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [questionCount, setQuestionCount] = useState<QuestionCount>(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<GeneratedQuizPreview | null>(null);

  const trimmedLen = sourceText.trim().length;
  const wordCount = trimmedLen ? sourceText.trim().split(/\s+/).filter(Boolean).length : 0;
  const fillRatio = Math.min(100, Math.round((trimmedLen / MAX_NOTES_LENGTH) * 100));

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateQuizGenerationInput({
      topic,
      sourceText,
      questionCount,
      difficulty,
    });

    if (!check.valid) {
      setError(check.error || 'Please check your topic and study notes.');
      return;
    }

    setGenerating(true);
    try {
      const result = await api.generateQuiz({
        topic: check.sanitizedTopic!,
        sourceText: check.sanitizedNotes!,
        questionCount,
        difficulty,
      });
      setPreview(result);
      onNotify?.({
        type: 'success',
        title: 'Quiz questions generated',
        message: `${result.questions.length} grounded questions ready to preview.`,
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not generate quiz questions. Please check your notes and try again.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleClear = () => {
    setTopic('');
    setSourceText('');
    setQuestionCount(5);
    setDifficulty('Medium');
    setError(null);
    setPreview(null);
  };

  const handleSave = async (startImmediately: boolean) => {
    if (!preview) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await api.saveQuiz({
        topic: preview.topic,
        sourceText: preview.source_text,
        difficulty: preview.difficulty,
        questions: preview.questions,
      });
      onQuizSaved(saved.quiz.id, startImmediately);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save quiz to database.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="animate-fade-up mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="surface-organic relative overflow-hidden bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 p-6 text-white shadow-xl shadow-pink-500/20 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-amber-300/25 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-hand text-xl text-amber-100">
              Turn your study notes into a playful challenge!
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Create Quiz From Notes
            </h1>
            <p className="mt-1 text-sm text-rose-50">
              Paste your course notes and let Gemini generate verified questions grounded strictly in
              your text.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/25 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Step Guide Strip */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className={`surface-organic border p-3.5 transition-colors ${
            !preview
              ? 'border-rose-300 bg-gradient-to-br from-rose-50/90 to-white shadow-sm'
              : 'border-violet-100 bg-white/75 text-slate-600'
          }`}
        >
          <p className="font-mono text-xs font-bold text-rose-700">Step 1 · Study Notebook</p>
          <p className="mt-0.5 text-xs text-slate-600">Add a clear topic and paste study notes</p>
        </div>
        <div
          className={`surface-organic-alt border p-3.5 transition-colors ${
            !preview
              ? 'border-amber-300 bg-gradient-to-br from-amber-50/90 to-white shadow-sm'
              : 'border-violet-100 bg-white/75 text-slate-600'
          }`}
        >
          <p className="font-mono text-xs font-bold text-amber-700">Step 2 · Customize</p>
          <p className="mt-0.5 text-xs text-slate-600">Pick 5, 10, or 15 items & difficulty</p>
        </div>
        <div
          className={`surface-organic border p-3.5 transition-colors ${
            preview
              ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-white shadow-sm'
              : 'border-violet-100 bg-white/75 text-slate-600'
          }`}
        >
          <p className="font-mono text-xs font-bold text-emerald-700">Step 3 · Preview & Play</p>
          <p className="mt-0.5 text-xs text-slate-600">Inspect questions, save, or start quiz</p>
        </div>
      </div>

      {error && preview && (
        <div
          role="alert"
          data-testid="create-quiz-error"
          className="animate-fade-up mt-5 flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 shadow-sm"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 text-rose-600 shrink-0" />
          <div>
            <p className="font-semibold">Cannot save quiz</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {!preview ? (
        <form
          onSubmit={handleGenerate}
          noValidate
          className="surface-notebook surface-organic mt-6 overflow-hidden"
        >
          {/* Notebook Spiral Top Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 bg-gradient-to-r from-rose-50/80 via-amber-50/70 to-violet-50/80 px-6 py-3.5">
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-rose-400 shadow-xs" />
              <span className="h-3 w-3 rounded-full bg-amber-400 shadow-xs" />
              <span className="h-3 w-3 rounded-full bg-emerald-400 shadow-xs" />
              <span className="h-3 w-3 rounded-full bg-violet-400 shadow-xs" />
            </div>
            <p className="font-hand text-lg text-violet-800">
              Notebook Tip: Clear definitions &amp; summaries make the best questions!
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <label htmlFor="quiz-topic" className="block text-sm font-bold text-slate-900">
                Study Topic
              </label>
              <p className="mt-0.5 text-xs text-slate-600">
                Give your quiz a concise subject title for your dashboard and Topic Battle arena.
              </p>
              <input
                id="quiz-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Binary Search Trees, Cellular Respiration, Operating Systems Scheduling"
                className="mt-2 w-full rounded-2xl border border-violet-200 bg-white px-4 py-3 text-sm text-slate-900 transition-colors focus:border-pink-500 focus:outline-none focus:ring-4 focus:ring-pink-500/15"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label htmlFor="quiz-notes" className="block text-sm font-bold text-slate-900">
                    Study Notes
                  </label>
                  <p className="text-xs text-slate-600">
                    Paste definitions, lecture notes, or textbook summaries (minimum 40 characters).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTopic('Binary Search Trees & Traversals');
                    setSourceText(SAMPLE_CS_NOTES);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-amber-700" />
                  Load Sample BST Notes
                </button>
              </div>
              <textarea
                id="quiz-notes"
                rows={9}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Paste your class notes, definitions, summaries, or textbook excerpts here..."
                className="bg-notebook-lines mt-2.5 w-full rounded-2xl border border-violet-200 bg-white/90 p-4 text-sm leading-8 text-slate-900 transition-colors focus:border-pink-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-500/15"
              />
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-violet-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-400 via-pink-500 to-violet-600 transition-all"
                  style={{ width: `${Math.max(trimmedLen > 0 ? 3 : 0, fillRatio)}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                <span>
                  {wordCount} words · {trimmedLen.toLocaleString()} /{' '}
                  {MAX_NOTES_LENGTH.toLocaleString()} characters
                </span>
                <span className="font-medium text-violet-700">
                  Questions are validated against these notes only
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <span className="block text-sm font-bold text-slate-900">Question Count</span>
                <div className="mt-2 grid grid-cols-3 gap-2 rounded-2xl border border-violet-100 bg-violet-50/70 p-1.5">
                  {ALLOWED_QUESTION_COUNTS.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`rounded-xl py-2.5 text-sm font-bold tabular-nums transition-transform cursor-pointer ${
                        questionCount === cnt
                          ? 'bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white/80 hover:text-violet-900'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-bold text-slate-900">Difficulty Level</span>
                <div className="mt-2 grid grid-cols-3 gap-2 rounded-2xl border border-violet-100 bg-violet-50/70 p-1.5">
                  {ALLOWED_DIFFICULTIES.map((diff) => {
                    const activeColor =
                      diff === 'Easy'
                        ? 'from-emerald-500 to-teal-500'
                        : diff === 'Medium'
                          ? 'from-amber-500 to-orange-500'
                          : 'from-rose-500 to-violet-600';
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setDifficulty(diff)}
                        className={`rounded-xl py-2.5 text-sm font-bold transition-transform cursor-pointer ${
                          difficulty === diff
                            ? `bg-gradient-to-r ${activeColor} text-white shadow-sm`
                            : 'text-slate-700 hover:bg-white/80 hover:text-violet-900'
                        }`}
                      >
                        {diff}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {generating && (
              <div className="rounded-2xl border border-pink-200 bg-gradient-to-r from-rose-50 via-amber-50/60 to-violet-50 p-4">
                <div className="flex items-center gap-3 text-sm font-semibold text-violet-900">
                  <Loader2 className="h-4 w-4 animate-spin text-pink-600" />
                  <span>Generating questions and verifying factual grounding...</span>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="h-3 w-3/4 animate-pulse rounded-full bg-pink-200/70" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-violet-200/60" />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                data-testid="create-quiz-error"
                className="animate-fade-up flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 shadow-sm"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 text-rose-600 shrink-0" />
                <div>
                  <p className="font-semibold">Cannot generate quiz</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-violet-100 pt-6">
              <button
                type="button"
                onClick={handleClear}
                disabled={generating}
                className="btn-pastel inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <Eraser className="h-4 w-4" />
                Clear
              </button>

              <button
                type="submit"
                disabled={generating}
                className="btn-creative inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating &amp; Validating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Quiz
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <section className="animate-fade-up mt-6 space-y-6">
          <div className="ticket-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 sm:p-7">
            <div>
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-bold">Quiz Generated &amp; Grounded</span>
                <span className="font-hand text-lg text-pink-700">· Ready to play!</span>
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900">
                {preview.topic}
              </h2>
              <p className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
                {preview.difficulty} · {preview.questions.length} Validated Questions
              </p>
              {preview.noteNotice && (
                <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {preview.noteNotice}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setPreview(null)}
                className="btn-pastel rounded-2xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                Edit Notes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-bold text-violet-900 transition-colors hover:bg-violet-100 disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Save Quiz
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="btn-creative inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                {saving ? 'Saving...' : 'Start Quiz'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {preview.questions.map((q, idx) => (
              <div
                key={idx}
                className={`surface-notebook p-6 ${
                  idx % 2 === 0 ? 'surface-organic' : 'surface-organic-alt'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-pink-700 tabular-nums">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                    <BookOpen className="h-3.5 w-3.5" />
                  </span>
                  <span>
                    Question {idx + 1} of {preview.questions.length}
                  </span>
                </div>
                <h3 className="font-display mt-2.5 text-lg font-bold text-slate-900">{q.stem}</h3>
                <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => (
                    <li
                      key={oIdx}
                      className="flex items-center gap-2.5 rounded-2xl border border-violet-100 bg-violet-50/40 px-4 py-3 text-sm text-slate-800"
                    >
                      <span className="font-mono inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold text-violet-700 shadow-xs">
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <span>{opt}</span>
                    </li>
                  ))}
                </ul>
                {q.source_excerpt && (
                  <div className="bg-notebook-lines mt-4 flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/50 p-3.5 text-xs text-slate-700">
                    <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>Grounded note excerpt: &ldquo;{q.source_excerpt}&rdquo;</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
