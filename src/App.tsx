import { useCallback, useEffect, useState } from 'react';
import { api, setMemoryToken } from './lib/api';
import type { UserProfile } from '../shared/types';
import { Navbar, WorkspaceShell, type AppView } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { DashboardView } from './components/DashboardView';
import { CreateQuizView } from './components/CreateQuizView';
import { TakeQuizView } from './components/TakeQuizView';
import { ResultsView } from './components/ResultsView';
import { QuestionReviewView } from './components/QuestionReviewView';
import { QuizArenaView } from './components/QuizArenaView';
import { ToastContainer, type ToastItem } from './components/Toast';
import { CreativeBackdrop } from './components/CreativeBackdrop';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [view, setView] = useState<AppView>('landing');
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [pendingViewAfterAuth, setPendingViewAfterAuth] = useState<AppView | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let active = true;
    api
      .session()
      .then((res) => {
        if (active && res.user) {
          setUser(res.user);
          setView('dashboard');
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const requireAuthThenGo = (target: AppView) => {
    if (user) {
      setView(target);
      return;
    }
    setPendingViewAfterAuth(target);
    setAuthModalMode('login');
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
    const next = pendingViewAfterAuth || 'dashboard';
    setPendingViewAfterAuth(null);
    setView(next);
    pushToast({
      type: 'success',
      title: `Welcome, ${authenticatedUser.name.split(' ')[0]}`,
      message: 'Your study decks and scores are ready.',
    });
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setMemoryToken(null);
    setUser(null);
    setActiveQuizId(null);
    setActiveAttemptId(null);
    setView('landing');
    pushToast({
      type: 'info',
      title: 'Signed out',
      message: 'Your quizzes remain safely saved in your account.',
    });
  };

  if (checkingAuth) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-creative-universe p-6">
        <CreativeBackdrop />
        <div className="surface-notebook relative z-10 flex items-center gap-3 rounded-3xl px-6 py-4">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
          <p className="font-display text-sm font-bold text-slate-800">
            Loading Smart Quiz Generator...
          </p>
        </div>
      </div>
    );
  }

  const renderPageContent = () => {
    if (view === 'landing' || !user) {
      return (
        <LandingPage
          user={user}
          onStartCreating={() => requireAuthThenGo('create')}
          onExploreArena={() => requireAuthThenGo('arena')}
          onAuthSuccess={handleAuthSuccess}
          onOpenAuthModal={(mode) => {
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
        />
      );
    }

    if (view === 'dashboard' || view === 'quizzes') {
      return (
        <DashboardView
          user={user}
          mode={view}
          onCreateQuiz={() => setView('create')}
          onOpenArena={() => setView('arena')}
          onStartQuiz={(quizId) => {
            setActiveQuizId(quizId);
            setView('take');
          }}
          onViewAttemptResults={(attemptId) => {
            setActiveAttemptId(attemptId);
            setView('results');
          }}
          onViewAttemptReview={(attemptId) => {
            setActiveAttemptId(attemptId);
            setView('review');
          }}
          onNotify={pushToast}
        />
      );
    }

    if (view === 'create') {
      return (
        <CreateQuizView
          onQuizSaved={(quizId, startImmediately) => {
            pushToast({
              type: 'success',
              title: startImmediately ? 'Quiz saved & starting' : 'Quiz saved to library',
              message: 'Your grounded questions are stored persistently.',
            });
            if (startImmediately) {
              setActiveQuizId(quizId);
              setView('take');
            } else {
              setView('quizzes');
            }
          }}
          onCancel={() => setView('dashboard')}
          onNotify={pushToast}
        />
      );
    }

    if (view === 'take' && activeQuizId) {
      return (
        <TakeQuizView
          quizId={activeQuizId}
          onAttemptSubmitted={(attemptId) => {
            setActiveAttemptId(attemptId);
            setView('results');
            pushToast({
              type: 'success',
              title: 'Quiz submitted',
              message: 'Your score has been calculated on the server.',
            });
          }}
          onExit={() => setView('dashboard')}
        />
      );
    }

    if (view === 'results' && activeAttemptId) {
      return (
        <ResultsView
          attemptId={activeAttemptId}
          onReviewMistakes={(attemptId) => {
            setActiveAttemptId(attemptId);
            setView('review');
          }}
          onRetryQuiz={(quizId) => {
            setActiveQuizId(quizId);
            setView('take');
          }}
          onCreateAnother={() => setView('create')}
          onReturnDashboard={() => setView('dashboard')}
        />
      );
    }

    if (view === 'review' && activeAttemptId) {
      return (
        <QuestionReviewView
          attemptId={activeAttemptId}
          onBackToResults={(attemptId) => {
            setActiveAttemptId(attemptId);
            setView('results');
          }}
          onRetryQuiz={(quizId) => {
            setActiveQuizId(quizId);
            setView('take');
          }}
        />
      );
    }

    if (view === 'arena') {
      return <QuizArenaView onCreateQuiz={() => setView('create')} onNotify={pushToast} />;
    }

    return null;
  };

  const inWorkspace = Boolean(user && view !== 'landing');

  return (
    <div className="relative flex min-h-screen flex-col bg-creative-universe text-slate-900">
      <CreativeBackdrop />

      {inWorkspace && user ? (
        <WorkspaceShell
          currentView={view}
          user={user}
          onNavigate={(next) => setView(next)}
          onLogout={handleLogout}
        >
          {renderPageContent()}
        </WorkspaceShell>
      ) : (
        <div className="relative z-10 flex min-h-screen flex-col">
          <Navbar
            currentView={view}
            user={user}
            onNavigate={(next) => {
              if (!user && next !== 'landing') {
                requireAuthThenGo(next);
              } else {
                setView(next);
              }
            }}
            onOpenAuth={(mode = 'login') => {
              setAuthModalMode(mode);
              setAuthModalOpen(true);
            }}
            onLogout={handleLogout}
          />

          <div className="flex-1">{renderPageContent()}</div>

          <footer className="border-t border-violet-100/90 bg-white/75 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-600 sm:px-6 lg:px-8">
              <p className="font-medium text-slate-700">
                Smart Quiz Generator — Turn Your Notes Into Knowledge. Learn Through Play.
              </p>
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => setView(user ? 'dashboard' : 'landing')}
                  className="font-semibold hover:text-violet-700 cursor-pointer"
                >
                  {user ? 'Dashboard' : 'Home'}
                </button>
                <button
                  type="button"
                  onClick={() => requireAuthThenGo('create')}
                  className="font-semibold hover:text-violet-700 cursor-pointer"
                >
                  Create Quiz
                </button>
                <button
                  type="button"
                  onClick={() => requireAuthThenGo('arena')}
                  className="font-semibold hover:text-violet-700 cursor-pointer"
                >
                  Quiz Arena
                </button>
              </div>
            </div>
          </footer>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingViewAfterAuth(null);
        }}
        onSuccess={handleAuthSuccess}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
