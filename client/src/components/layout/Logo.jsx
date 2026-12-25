export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect x="0" y="0" width="32" height="32" rx="6" fill="#EAAA00" />
        <circle cx="16" cy="16" r="10" fill="#3A0F34" />
        <path d="M9.5 11.5 C14 14, 18 18, 22.5 20.5" stroke="#DDE3E8" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[22px] font-bold tracking-[-0.02em] text-text leading-none">
        Krikbuzz <span className="text-yellow">Live</span>
      </span>
    </span>
  );
}
