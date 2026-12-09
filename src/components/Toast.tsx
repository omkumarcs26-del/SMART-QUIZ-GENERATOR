import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), 4200);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const tone =
    toast.type === 'success'
      ? 'border-emerald-200 bg-white/95 text-slate-900 shadow-emerald-950/10'
      : toast.type === 'error'
        ? 'border-rose-200 bg-white/95 text-slate-900 shadow-rose-950/10'
        : 'border-violet-200 bg-white/95 text-slate-900 shadow-violet-950/10';

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  const iconTone =
    toast.type === 'success'
      ? 'bg-emerald-100 text-emerald-700'
      : toast.type === 'error'
        ? 'bg-rose-100 text-rose-700'
        : 'bg-violet-100 text-violet-700';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-fade-up pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-3.5 shadow-xl backdrop-blur-md ${tone}`}
    >
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
        {toast.message && <p className="mt-0.5 text-xs text-slate-600">{toast.message}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-violet-50 hover:text-slate-700 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-50 flex flex-col gap-2.5 sm:bottom-6 sm:right-6">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
