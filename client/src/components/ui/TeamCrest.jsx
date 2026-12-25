export function TeamCrest({ code, size = 'md' }) {
  const isMum = String(code).toUpperCase() === 'MUM';
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  return (
    <svg
      viewBox="0 0 40 40"
      className={`${dim} shrink-0`}
      aria-hidden="true"
    >
      {/* Shield crest */}
      <path
        d="M6 5 H34 V21 C34 29 20 36 20 36 C20 36 6 29 6 21 Z"
        fill="#3A0F34"
        stroke={isMum ? '#DDE3E8' : '#EAAA00'}
        strokeWidth="2"
      />
      {/* Diagonal flag sash */}
      <path
        d="M7 16 L33 9 V15 L7 22 Z"
        fill={isMum ? '#4A6378' : '#EAAA00'}
        opacity="0.9"
      />
      {/* Emblem */}
      {isMum ? (
        <path
          d="M12 25 Q 16 21, 20 25 T 28 25"
          fill="none"
          stroke="#DDE3E8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <polygon
          points="20,17 22,22 27,22 23,25 24.5,30 20,27 15.5,30 17,25 13,22 18,22"
          fill="#FFFFFF"
        />
      )}
    </svg>
  );
}
