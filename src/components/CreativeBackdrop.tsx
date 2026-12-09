export function CreativeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle Notebook Dot Matrix */}
      <div className="bg-notebook-dots absolute inset-0 opacity-65" />

      {/* Animated Pastel Glowing Orbs */}
      <div
        className="animate-orb-slow absolute -left-24 -top-20 h-[420px] w-[420px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255,154,139,0.55) 0%, rgba(255,214,170,0.28) 55%, transparent 75%)',
        }}
      />
      <div
        className="animate-orb-slower absolute -right-20 top-12 h-[460px] w-[460px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(196,181,253,0.6) 0%, rgba(244,114,182,0.28) 55%, transparent 75%)',
        }}
      />
      <div
        className="animate-orb-slow absolute left-1/3 top-1/2 h-[380px] w-[380px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(110,231,183,0.48) 0%, rgba(165,243,252,0.24) 55%, transparent 75%)',
        }}
      />
      <div
        className="animate-orb-slower absolute bottom-0 right-1/4 h-[360px] w-[360px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(253,230,138,0.55) 0%, rgba(251,191,146,0.25) 55%, transparent 75%)',
        }}
      />

      {/* Floating Organic SVG Shapes */}
      <svg
        className="animate-float-gentle absolute right-10 top-28 hidden h-28 w-28 text-violet-300/40 lg:block"
        viewBox="0 0 120 120"
        fill="currentColor"
      >
        <path d="M92.3,23.1c11.8,10.2,19.1,26.1,16.5,40.7c-2.6,14.6-15.1,27.9-29.8,34.4c-14.7,6.5-31.6,6.1-44.7-2.1C21.2,87.9,11.9,71.9,11.2,55.5C10.5,39.1,18.4,22.3,31.4,13.6C44.4,4.9,62.5,4.2,76.3,10.3C82.4,13,87.8,18.1,92.3,23.1z" />
      </svg>

      <svg
        className="animate-float-gentle absolute bottom-24 left-8 hidden h-24 w-24 text-rose-300/40 md:block"
        style={{ animationDelay: '1.8s' }}
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <path d="M77.7,18.6c9.9,7.7,16.7,20.1,15.9,32.2c-0.8,12.1-9.2,23.8-20.2,30.2c-11,6.4-24.6,7.5-35.9,2.2C26.2,77.9,17.2,66.2,14.7,53.1C12.2,40,16.2,25.5,25.8,17.2C35.4,8.9,50.5,6.8,63.2,10.1C68.9,11.6,73.7,15.1,77.7,18.6z" />
      </svg>

      {/* Lightweight Decorative Twinkle Sparkles */}
      <svg
        className="animate-twinkle absolute left-[18%] top-[24%] h-4 w-4 text-amber-400/70"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
      <svg
        className="animate-twinkle absolute right-[22%] top-[42%] h-3.5 w-3.5 text-pink-400/65"
        style={{ animationDelay: '1.4s' }}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
      <svg
        className="animate-twinkle absolute left-[58%] bottom-[16%] h-4 w-4 text-emerald-400/65"
        style={{ animationDelay: '2.5s' }}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
      </svg>
    </div>
  );
}
