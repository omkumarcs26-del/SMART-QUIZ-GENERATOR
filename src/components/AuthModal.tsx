import { useEffect, useState, type FormEvent } from 'react';
import { GraduationCap, Lock, Mail, Sparkles, User, X } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { UserProfile } from '../../shared/types';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export function AuthModal({ isOpen, initialMode, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'tutor'>('student');
  const [studyGoal, setStudyGoal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await api.login(email, password);
        onSuccess(user);
      } else {
        const user = await api.register({ name, email, password, role, studyGoal });
        onSuccess(user);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const user = await api.demoLogin();
      onSuccess(user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign into demo account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-violet-950/55 p-4 backdrop-blur-sm"
    >
      <div className="animate-fade-up w-full max-w-md overflow-hidden rounded-[28px_16px_28px_16px] border border-violet-200 bg-white shadow-2xl shadow-violet-950/25">
        <div className="bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 px-6 py-5 text-white sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <GraduationCap className="h-5 w-5 text-amber-100" />
              </span>
              <div>
                <h2 id="auth-dialog-title" className="font-display text-xl font-bold">
                  {mode === 'login' ? 'Welcome back' : 'Create your study account'}
                </h2>
                <p className="font-hand text-base leading-tight text-amber-100">
                  {mode === 'login'
                    ? "Let's learn something new today!"
                    : 'Your little learning journey starts here...'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="rounded-xl p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-violet-50 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-xl py-2 text-sm font-semibold cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-violet-950 shadow-sm'
                  : 'text-slate-600 hover:text-violet-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-xl py-2 text-sm font-semibold cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-violet-950 shadow-sm'
                  : 'text-slate-600 hover:text-violet-900'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-semibold text-slate-700">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-pink-400" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="w-full rounded-xl border border-violet-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-pink-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full rounded-xl border border-violet-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-semibold text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-pink-400" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-violet-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-role" className="block text-sm font-semibold text-slate-700">
                    Role
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'student' | 'tutor')}
                    className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                  >
                    <option value="student">Student</option>
                    <option value="tutor">Peer Tutor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="auth-goal" className="block text-sm font-semibold text-slate-700">
                    Study Focus
                  </label>
                  <input
                    id="auth-goal"
                    type="text"
                    value={studyGoal}
                    onChange={(e) => setStudyGoal(e.target.value)}
                    placeholder="Midterms, DSA, Biology"
                    className="mt-1.5 w-full rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-creative w-full rounded-2xl py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <div className="mt-5 border-t border-dashed border-violet-200 pt-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoLogin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-rose-50 py-2.5 text-sm font-semibold text-rose-900 transition-colors hover:from-amber-100 hover:to-rose-100 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-orange-500" />
              Continue with Seeded Student Account
            </button>
            <p className="mt-2 text-center text-xs text-slate-500">
              Includes 3 sample study decks so you can test quizzes and all 5 arena games immediately.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
