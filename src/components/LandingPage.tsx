import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardPaste,
  Gamepad2,
  Layers,
  Shield,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Timer,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { UserProfile } from '../../shared/types';
import { WavyDivider } from './ui/WavyDivider';

interface LandingPageProps {
  user: UserProfile | null;
  onStartCreating: () => void;
  onExploreArena: () => void;
  onAuthSuccess: (user: UserProfile) => void;
  onOpenAuthModal: (mode: 'login' | 'register') => void;
}

export function LandingPage({
  user,
  onStartCreating,
  onExploreArena,
  onAuthSuccess,
  onOpenAuthModal,
}: LandingPageProps) {
  const [quickMode, setQuickMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleQuickAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const signedUser =
        quickMode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, password, role: 'student' });
      onAuthSuccess(signedUser);
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemo = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const demoUser = await api.demoLogin();
      onAuthSuccess(demoUser);
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Demo sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const arenaHighlights = [
    {
      title: 'Speed Challenge',
      desc: '60-second sprint with streak multipliers',
      icon: Timer,
      iconBg: 'bg-orange-100 text-orange-600',
      tint: 'from-orange-50/90 to-amber-50/70 border-orange-200/70',
    },
    {
      title: 'Daily Quiz',
      desc: 'One verified daily practice set per day',
      icon: Calendar,
      iconBg: 'bg-amber-100 text-amber-700',
      tint: 'from-amber-50/90 to-rose-50/70 border-amber-200/70',
    },
    {
      title: 'Survival Quiz',
      desc: 'Three shield lives until deck completion',
      icon: Shield,
      iconBg: 'bg-rose-100 text-rose-600',
      tint: 'from-rose-50/90 to-pink-50/70 border-rose-200/70',
    },
    {
      title: 'Topic Battle',
      desc: 'Beat personal bests on chosen topics',
      icon: Swords,
      iconBg: 'bg-emerald-100 text-emerald-700',
      tint: 'from-emerald-50/90 to-teal-50/70 border-emerald-200/70',
    },
    {
      title: 'Flashcard Challenge',
      desc: 'Flip cards and mark mastery status',
      icon: Layers,
      iconBg: 'bg-violet-100 text-violet-700',
      tint: 'from-violet-50/90 to-fuchsia-50/70 border-violet-200/70',
    },
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="font-hand text-2xl font-semibold text-violet-700 sm:text-3xl">
              Your little learning journey starts here...
            </p>
            <h1
              className="font-display mt-2 max-w-2xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]"
              style={{ textWrap: 'balance' }}
            >
              Turn Your Notes Into Knowledge.{' '}
              <span className="bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 bg-clip-text text-transparent">
                Learn Through Play.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              Paste your lecture summaries, textbook excerpts, or lab notes to generate verified
              practice quizzes anchored directly in your material—then reinforce recall across five
              interactive learning games.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartCreating}
                className="btn-creative inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Creating Quiz
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onExploreArena}
                className="btn-pastel inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gamepad2 className="h-4 w-4 text-pink-600" />
                Explore Quiz Games
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed border-violet-200 pt-5 text-sm font-semibold text-slate-600">
              <span>Grounded in your notes</span>
              <span aria-hidden="true" className="text-pink-400">
                ·
              </span>
              <span>Server-verified scoring</span>
              <span aria-hidden="true" className="text-pink-400">
                ·
              </span>
              <span>5 Quiz Arena modes</span>
            </div>
          </div>

          {/* Creative SVG + Layered Digital Notebook Composition */}
          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="animate-float-gentle absolute -inset-4 rounded-[48px_24px_56px_28px] bg-gradient-to-br from-orange-200/55 via-pink-200/50 to-violet-200/60 blur-xl"
            />
            <div className="surface-notebook surface-organic relative overflow-hidden p-5 sm:p-7">
              {/* Notebook Binder Spiral Accent */}
              <div className="mb-4 flex items-center justify-between border-b border-dashed border-violet-200 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-pink-600" />
                  <span className="font-display text-sm font-bold text-slate-900">
                    Study Notebook Preview
                  </span>
                </div>
                <span className="font-hand text-lg font-semibold text-violet-700">
                  Let&apos;s learn something new today!
                </span>
              </div>

              {/* Ruled Study Sheet Card */}
              <div className="bg-notebook-lines rounded-2xl border border-amber-200/70 bg-amber-50/45 p-4 sm:p-5">
                <p className="text-xs font-bold text-orange-600">Your Pasted Notes</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  &ldquo;A binary search tree stores keys greater than its left subtree and less
                  than its right subtree, supporting O(log n) balanced lookup...&rdquo;
                </p>
              </div>

              {/* Arrow + Grounded Output */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[22px_12px_22px_12px] border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-4">
                  <p className="text-xs font-bold text-emerald-700">Grounded Prompt</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    Inorder traversal visits BST keys in which order?
                  </p>
                  <p className="font-hand mt-2 text-base text-emerald-800">
                    Verified from line 4 of your notes!
                  </p>
                </div>

                <div className="ticket-card rounded-2xl p-4">
                  <p className="text-xs font-bold text-violet-700">Active Recall Play</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      92%
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-pink-500 text-white shadow-sm">
                      <Sparkles className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="font-hand mt-1.5 text-base text-pink-700">
                    Mistakes help you grow!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WavyDivider fillClassName="text-white/75" />

      {/* How It Works */}
      <section className="bg-white/75 py-14 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-hand text-2xl font-semibold text-pink-600">
              Three easy steps from page to mastery
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How Smart Quiz Generator Works
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Built like a colourful digital notebook paired with verified AI practice.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="surface-notebook surface-organic surface-card-hover bg-gradient-to-br from-rose-50/85 via-white to-amber-50/75 p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-md shadow-rose-500/20">
                  <ClipboardPaste className="h-5 w-5" />
                </span>
                <span className="font-mono text-xs font-bold text-rose-700">01. Paste Notes</span>
              </div>
              <h3 className="font-display mt-5 text-lg font-bold text-slate-900">
                Supply Your Course Material
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Enter your topic, paste lecture notes, choose 5, 10, or 15 questions, and select
                Easy, Medium, or Hard difficulty. Empty or insufficient notes are automatically
                caught.
              </p>
              <p className="font-hand mt-3 text-lg text-rose-700">
                Even short study summaries work great!
              </p>
            </div>

            <div className="surface-notebook surface-organic-alt surface-card-hover bg-gradient-to-br from-emerald-50/85 via-white to-cyan-50/75 p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20">
                  <Sparkles className="h-5 w-5" />
                </span>
                <span className="font-mono text-xs font-bold text-emerald-700">
                  02. AI Verification
                </span>
              </div>
              <h3 className="font-display mt-5 text-lg font-bold text-slate-900">
                Two-Pass Grounded Questions
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Gemini generates structured four-option questions strictly from your notes, then a
                second validation pass removes ambiguous distractors and ungrounded facts.
              </p>
              <p className="font-hand mt-3 text-lg text-emerald-700">
                Anchored directly to your sentences!
              </p>
            </div>

            <div className="surface-notebook surface-organic surface-card-hover bg-gradient-to-br from-violet-50/85 via-white to-pink-50/75 p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-md shadow-violet-500/20">
                  <Gamepad2 className="h-5 w-5" />
                </span>
                <span className="font-mono text-xs font-bold text-violet-700">
                  03. Play & Review
                </span>
              </div>
              <h3 className="font-display mt-5 text-lg font-bold text-slate-900">
                Learn From Mistakes & Games
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Attempt quizzes with server-side grading, inspect simple explanations tied to source
                note excerpts, and challenge yourself across five Quiz Arena game modes.
              </p>
              <p className="font-hand mt-3 text-lg text-violet-700">
                Ready for another challenge?
              </p>
            </div>
          </div>
        </div>
      </section>

      <WavyDivider fillClassName="text-white/75" flip />

      {/* Capabilities Asymmetric Bento */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-hand text-2xl font-semibold text-violet-700">
              Keep practising, you&apos;re getting better!
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built for Genuine Retention, Not Guesswork
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Every quiz, attempt, and game score is saved to your account so you can resume study
              from any device.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="surface-notebook surface-organic p-7 lg:col-span-2">
              <div className="flex items-center gap-3 text-slate-900">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm">
                  <Gamepad2 className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold">
                    Quiz Arena: Five Interactive Study Games
                  </h3>
                  <p className="font-hand text-base text-pink-600">
                    Pick a ticket and play with your own notes!
                  </p>
                </div>
              </div>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                Reinforce your saved study decks through varied retrieval modes—timed sprints, daily
                streaks, mistake-limited survival, topic duels, and self-paced flashcards.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {arenaHighlights.map((game) => {
                  const Icon = game.icon;
                  return (
                    <div
                      key={game.title}
                      className={`surface-card-hover rounded-[20px_10px_20px_10px] border bg-gradient-to-br p-4 ${game.tint}`}
                    >
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${game.iconBg}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <p className="mt-3 text-sm font-bold text-slate-900">{game.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{game.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="surface-organic-alt flex flex-col justify-between bg-gradient-to-br from-violet-900 via-fuchsia-900 to-rose-900 p-7 text-white shadow-xl shadow-violet-950/20">
              <div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-amber-200">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <h3 className="font-display mt-5 text-xl font-bold">
                  Answer Integrity & Mistake Review
                </h3>
                <p className="font-hand mt-1 text-lg text-pink-200">Mistakes help you grow!</p>
                <p className="mt-2 text-sm leading-relaxed text-violet-100">
                  Correct options remain hidden on the server until submission. Every review screen
                  pairs your choice with a plain-language explanation and the exact excerpt from
                  your notes.
                </p>
              </div>
              <div className="mt-6 space-y-2.5 border-t border-white/15 pt-5 text-sm text-violet-100">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>Duplicate submission protection</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Target className="h-4 w-4 text-amber-200 shrink-0" />
                  <span>Server-side score calculation</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Layers className="h-4 w-4 text-pink-200 shrink-0" />
                  <span>Cross-device saved history</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Account Access Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
        <div className="surface-notebook surface-organic grid grid-cols-1 items-center gap-10 p-8 lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-6">
            <p className="font-hand text-2xl font-semibold text-orange-600">
              Open your digital study notebook
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {user ? `Signed in as ${user.name}` : 'Save Your Quizzes Across Every Device'}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {user
                ? 'Your account is active. Open your Student Dashboard to review recent scores, create a new quiz from notes, or jump straight into the Quiz Arena.'
                : 'Register a free student or peer tutor account, sign in with existing credentials, or launch with the seeded student profile to explore pre-built Computer Science, DBMS, and Biology decks.'}
            </p>
            {user ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onStartCreating}
                  className="btn-creative rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer"
                >
                  Create New Quiz
                </button>
                <button
                  type="button"
                  onClick={onExploreArena}
                  className="btn-pastel rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer"
                >
                  Open Quiz Arena
                </button>
              </div>
            ) : (
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-rose-50 px-5 py-3 text-sm font-semibold text-rose-900 transition-colors hover:from-amber-100 hover:to-rose-100 disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-orange-500" />
                  Try Seeded Student Account
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('login')}
                  className="btn-pastel rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer"
                >
                  Open Full Sign-In Dialog
                </button>
              </div>
            )}
          </div>

          {!user && (
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-violet-200/80 bg-gradient-to-br from-rose-50/75 via-white to-violet-50/75 p-6 shadow-sm">
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-violet-100/70 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMode('register');
                      setAuthError(null);
                    }}
                    className={`rounded-xl py-2 text-sm font-semibold cursor-pointer ${
                      quickMode === 'register'
                        ? 'bg-white text-violet-950 shadow-sm'
                        : 'text-slate-600 hover:text-violet-900'
                    }`}
                  >
                    Register
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMode('login');
                      setAuthError(null);
                    }}
                    className={`rounded-xl py-2 text-sm font-semibold cursor-pointer ${
                      quickMode === 'login'
                        ? 'bg-white text-violet-950 shadow-sm'
                        : 'text-slate-600 hover:text-violet-900'
                    }`}
                  >
                    Sign In
                  </button>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
                  >
                    {authError}
                  </div>
                )}

                <form onSubmit={handleQuickAuth} className="mt-4 space-y-3">
                  {quickMode === 'register' && (
                    <div>
                      <label htmlFor="landing-name" className="block text-xs font-semibold text-slate-700">
                        Full Name
                      </label>
                      <input
                        id="landing-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Priya Sharma"
                        className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="landing-email" className="block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      id="landing-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu"
                      className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="landing-password" className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <input
                      id="landing-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="btn-creative w-full rounded-2xl py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {authLoading
                      ? 'Working...'
                      : quickMode === 'register'
                        ? 'Create Student Account'
                        : 'Sign In to Dashboard'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
