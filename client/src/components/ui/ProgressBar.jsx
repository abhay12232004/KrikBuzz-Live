export function ProgressBar({ value = 0, max = 1, label }) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, value));
  const pct = Math.round((clamped / safeMax) * 100);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <div className="text-sm text-text-2 tabular-nums">{label}</div>}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label || 'Progress'}
        className="w-full h-2.5 bg-surface-2 rounded-[4px] overflow-hidden border border-border"
      >
        <div
          className="h-full bg-yellow transition-all duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
