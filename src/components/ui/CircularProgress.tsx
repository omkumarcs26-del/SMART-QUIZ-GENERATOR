interface CircularProgressProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'creative';
}

export function CircularProgress({
  percentage,
  size = 140,
  strokeWidth = 12,
  label,
  sublabel,
  accent = 'creative',
}: CircularProgressProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeGradient =
    accent === 'emerald'
      ? ['#10b981', '#06b6d4']
      : accent === 'amber'
        ? ['#f59e0b', '#fb7185']
        : accent === 'rose'
          ? ['#f43f5e', '#fb923c']
          : accent === 'indigo'
            ? ['#8b5cf6', '#ec4899']
            : ['#f97316', '#ec4899', '#8b5cf6'];

  const gradId = `ring-${accent}-${size}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={strokeGradient[0]} />
            {strokeGradient[2] ? (
              <>
                <stop offset="50%" stopColor={strokeGradient[1]} />
                <stop offset="100%" stopColor={strokeGradient[2]} />
              </>
            ) : (
              <stop offset="100%" stopColor={strokeGradient[1]} />
            )}
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(233, 213, 255, 0.55)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[11px] font-semibold text-slate-500">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
