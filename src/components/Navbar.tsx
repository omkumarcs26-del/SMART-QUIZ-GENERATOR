import { useState, type ReactNode } from 'react';
import {
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Gamepad2,
  GraduationCap,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import type { UserProfile } from '../../shared/types';

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'create'
  | 'quizzes'
  | 'take'
  | 'results'
  | 'review'
  | 'arena';

interface NavbarProps {
  currentView: AppView;
  user: UserProfile | null;
  onNavigate: (view: AppView) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
}

const VIEW_META: Record<AppView, { title: string; handNote: string }> = {
  landing: {
    title: 'Overview',
    handNote: 'Your little learning journey starts here...',
  },
  dashboard: {
    title: 'Your Learning Dashboard',
    handNote: "Let's learn something new today!",
  },
  create: {
    title: 'Create Your Quiz',
    handNote: 'Turn class notes into crisp active-recall prompts!',
  },
  quizzes: {
    title: 'My Saved Quizzes',
    handNote: "Keep practising, you're getting better!",
  },
  take: {
    title: 'Quiz Session',
    handNote: 'Focus mode — trust what you studied!',
  },
  results: {
    title: 'Your Results',
    handNote: 'Every attempt builds stronger memory!',
  },
  review: {
    title: 'Annotated Review',
    handNote: 'Mistakes help you grow!',
  },
  arena: {
    title: 'Quiz Arena',
    handNote: 'Ready for another challenge?',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SQ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar({
  currentView,
  user,
  onNavigate,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = user
    ? [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'create', label: 'Create Quiz' },
        { id: 'arena', label: 'Quiz Arena' },
        { id: 'quizzes', label: 'My Quizzes' },
      ]
    : [
        { id: 'landing', label: 'Overview' },
        { id: 'create', label: 'Create Quiz' },
        { id: 'arena', label: 'Quiz Arena' },
      ];

  const handleNav = (view: AppView) => {
    setMobileOpen(false);
    if (!user && view !== 'landing') {
      onOpenAuth('login');
      return;
    }
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-violet-100/90 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate(user ? 'dashboard' : 'landing')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-white shadow-md shadow-pink-500/25">
            <GraduationCap className="h-4.5 w-4.5" />
          </span>
          <span>Smart Quiz Generator</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                  active
                    ? 'text-violet-800 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-1 after:rounded-full after:bg-gradient-to-r after:from-orange-500 after:via-pink-500 after:to-violet-600'
                    : 'text-slate-600 hover:text-violet-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              className="btn-pastel rounded-2xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              Sign Out ({user.name.split(' ')[0]})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="btn-creative rounded-2xl px-5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-200 bg-white/90 text-slate-700 hover:bg-violet-50 cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-violet-100 bg-white/95 px-4 py-4 backdrop-blur-lg md:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold cursor-pointer ${
                  currentView === item.id
                    ? 'bg-gradient-to-r from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-violet-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="mt-2 border-t border-violet-100 pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="btn-pastel w-full rounded-2xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  Sign Out ({user.name})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="btn-creative w-full rounded-2xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

interface WorkspaceShellProps {
  currentView: AppView;
  user: UserProfile;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
  children: ReactNode;
}

export function WorkspaceShell({
  currentView,
  user,
  onNavigate,
  onLogout,
  children,
}: WorkspaceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryLinks: Array<{
    id: AppView;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
    accentBg: string;
    accentText: string;
    activeGrad: string;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Home',
      icon: LayoutDashboard,
      accentBg: 'bg-rose-100',
      accentText: 'text-rose-600',
      activeGrad: 'from-rose-500 via-pink-500 to-violet-600',
    },
    {
      id: 'create',
      label: 'Create Quiz',
      shortLabel: 'Create',
      icon: FilePlus2,
      accentBg: 'bg-emerald-100',
      accentText: 'text-emerald-700',
      activeGrad: 'from-emerald-500 via-teal-500 to-cyan-600',
    },
    {
      id: 'arena',
      label: 'Quiz Arena',
      shortLabel: 'Arena',
      icon: Gamepad2,
      accentBg: 'bg-violet-100',
      accentText: 'text-violet-700',
      activeGrad: 'from-violet-600 via-fuchsia-600 to-pink-500',
    },
    {
      id: 'quizzes',
      label: 'My Quizzes',
      shortLabel: 'Library',
      icon: Library,
      accentBg: 'bg-amber-100',
      accentText: 'text-amber-700',
      activeGrad: 'from-amber-500 via-orange-500 to-rose-500',
    },
  ];

  const meta = VIEW_META[currentView] ?? VIEW_META.dashboard;

  const isNavItemActive = (id: AppView) => {
    if (currentView === id) return true;
    if (
      (currentView === 'take' || currentView === 'results' || currentView === 'review') &&
      id === 'quizzes'
    ) {
      return true;
    }
    return false;
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-1">
      {/* Desktop Colourful Notebook Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:justify-between sticky top-0 h-screen shrink-0 overflow-hidden border-r border-violet-200/70 bg-white/82 backdrop-blur-xl transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[86px]' : 'w-[272px]'
        }`}
      >
        <div className="flex flex-col p-4">
          {/* Brand Header */}
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between'
            } gap-2 pb-4 border-b border-violet-100`}
          >
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              title="Smart Quiz Generator"
              className="inline-flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-white shadow-md shadow-pink-500/25">
                <GraduationCap className="h-5 w-5" />
              </span>
              {!collapsed && (
                <span className="min-w-0">
                  <span className="block font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
                    Smart Quiz
                  </span>
                  <span className="block font-hand text-base leading-none text-violet-700 whitespace-nowrap">
                    Creative Notebook
                  </span>
                </span>
              )}
            </button>

            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-violet-200/80 bg-violet-50/70 text-violet-700 transition-colors hover:bg-violet-100 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mx-auto mt-3 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 text-violet-700 transition-colors hover:bg-violet-100 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          {/* Sidebar Nav */}
          <nav aria-label="Primary navigation" className="mt-5 flex flex-col gap-2">
            {primaryLinks.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex items-center gap-3 rounded-[18px_10px_18px_12px] px-2.5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap ${
                    collapsed ? 'justify-center' : ''
                  } ${
                    active
                      ? `bg-gradient-to-r ${item.activeGrad} text-white shadow-lg shadow-pink-500/20`
                      : 'text-slate-700 hover:bg-gradient-to-r hover:from-rose-50/80 hover:to-violet-50/80 hover:text-violet-950'
                  }`}
                >
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? 'bg-white/25 text-white'
                        : `${item.accentBg} ${item.accentText} group-hover:scale-105 transition-transform duration-150`
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}

            <div className="my-2 border-t border-dashed border-violet-200/80" />

            <button
              type="button"
              onClick={() => onNavigate('landing')}
              title="Overview Page"
              className={`group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-amber-50/80 hover:text-amber-950 cursor-pointer whitespace-nowrap ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100/80 text-amber-700 group-hover:scale-105 transition-transform duration-150">
                <Home className="h-4 w-4" />
              </span>
              {!collapsed && <span className="truncate">Landing Overview</span>}
            </button>
          </nav>

          {/* Handwritten Notebook Tip Card in Sidebar */}
          {!collapsed && (
            <div className="mt-5 rounded-[20px_12px_20px_12px] border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-rose-50/60 to-violet-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                <span>Study Note</span>
              </div>
              <p className="font-hand mt-1 text-lg leading-snug text-slate-700">
                Keep practising, you&apos;re getting better!
              </p>
            </div>
          )}
        </div>

        {/* Sidebar Profile Footer */}
        <div className="border-t border-violet-100 p-4">
          <div
            className={`flex items-center gap-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-rose-50/80 via-white to-violet-50/80 p-2.5 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 font-display text-xs font-bold text-white shadow-sm">
              {getInitials(user.name)}
            </span>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{user.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {user.studyGoal || (user.role === 'tutor' ? 'Peer Tutor' : 'Student')}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onLogout}
            title={`Sign Out (${user.name})`}
            className={`mt-2.5 flex w-full items-center gap-2 rounded-xl border border-rose-200/80 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer whitespace-nowrap ${
              collapsed ? 'justify-center px-2' : 'justify-center'
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            {!collapsed && <span>Sign Out ({user.name.split(' ')[0]})</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-30 border-b border-violet-100/90 bg-white/78 backdrop-blur-lg">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              {/* Mobile Brand Mark */}
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                aria-label="Go to Dashboard"
                className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-white shadow-sm cursor-pointer"
              >
                <GraduationCap className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
                  {meta.title}
                </p>
                <p className="hidden sm:block truncate font-hand text-base leading-none text-violet-700">
                  {meta.handNote}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {currentView !== 'create' && currentView !== 'take' && (
                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="btn-creative hidden sm:inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Create Quiz
                </button>
              )}

              {currentView !== 'arena' && currentView !== 'take' && (
                <button
                  type="button"
                  onClick={() => onNavigate('arena')}
                  className="btn-pastel hidden sm:inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Gamepad2 className="h-3.5 w-3.5 text-pink-600" />
                  Quiz Arena
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close workspace menu' : 'Open workspace menu'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-200 bg-white/90 text-slate-700 hover:bg-violet-50 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-violet-100 bg-white/95 px-4 py-3 backdrop-blur-lg lg:hidden">
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-violet-100 bg-gradient-to-r from-rose-50/80 to-violet-50/80 p-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-pink-500 to-violet-600 text-xs font-bold text-white">
                  {getInitials(user.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{user.name}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {primaryLinks.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onNavigate(item.id);
                      }}
                      className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold cursor-pointer ${
                        active
                          ? `bg-gradient-to-r ${item.activeGrad} text-white shadow-sm`
                          : 'border border-violet-100 bg-white text-slate-700 hover:bg-violet-50'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('landing');
                  }}
                  className="flex-1 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="flex-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace Body */}
        <div className="flex-1 pb-20 lg:pb-0">{children}</div>

        {/* Footer */}
        <footer className="border-t border-violet-100/90 bg-white/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-600 sm:px-6 lg:px-8">
            <p className="flex items-center gap-2 font-medium text-slate-700">
              <BookOpenCheck className="h-4 w-4 text-pink-600" />
              <span>
                Smart Quiz Generator — Turn Your Notes Into Knowledge. Learn Through Play.
              </span>
            </p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="font-semibold hover:text-violet-700 cursor-pointer"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="font-semibold hover:text-violet-700 cursor-pointer"
              >
                Create Quiz
              </button>
              <button
                type="button"
                onClick={() => onNavigate('arena')}
                className="font-semibold hover:text-violet-700 cursor-pointer"
              >
                Quiz Arena
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Compact Mobile Bottom Nav */}
      {currentView !== 'take' && (
        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-violet-200/80 bg-white/92 px-2 backdrop-blur-lg lg:hidden"
        >
          {primaryLinks.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  active ? 'text-violet-700' : 'text-slate-500 hover:text-violet-700'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? item.accentText : ''}`} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
