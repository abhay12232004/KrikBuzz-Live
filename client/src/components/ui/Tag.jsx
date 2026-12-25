export function Tag({ children, variant = 'simulated', className = '' }) {
  const styles = {
    live: 'bg-yellow text-bg border border-transparent tracking-[0.04em]',
    simulated: 'bg-surface-2/70 text-text-2 border border-border-strong',
    ai: 'bg-surface-2 text-blue-text border border-border',
    auto: 'bg-surface-2/60 text-text-3 border border-border',
    paused: 'bg-surface-2 text-text-2 border border-border-strong'
  };

  return (
    <span
      className={`inline-flex items-center rounded-[4px] px-2.5 py-[3px] text-[11px] font-semibold uppercase tracking-[0.04em] leading-[1.35] ${styles[variant] || styles.simulated} ${className}`}
    >
      {children}
    </span>
  );
}
