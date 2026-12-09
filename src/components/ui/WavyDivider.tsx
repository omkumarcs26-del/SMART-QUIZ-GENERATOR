interface WavyDividerProps {
  fillClassName?: string;
  flip?: boolean;
}

export function WavyDivider({
  fillClassName = 'text-white/75',
  flip = false,
}: WavyDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''}`}
    >
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className={`block h-8 w-full sm:h-12 ${fillClassName}`}
        fill="currentColor"
      >
        <path d="M0,32 C240,76 480,0 720,34 C960,68 1200,12 1440,36 L1440,72 L0,72 Z" />
      </svg>
    </div>
  );
}
