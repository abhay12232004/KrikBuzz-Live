export function Tag({ children, variant = 'simulated', className = '' }) {
  const styles = {
    live: 'bg-crimson text-text border border-transparent',
    simulated: 'bg-transparent text-yellow border border-yellow',
    ai: 'bg-surface-2 text-blue-text border border-border',
    auto: 'bg-surface-2 text-text-2 border border-border',
    paused: 'bg-surface-2 text-text-2 border border-border-strong'
  };

  return (
    <span
      className={`inline-flex items-center rounded-[4px] px-2 py-[2px] text-[12px] font-semibold leading-[1.35] ${styles[variant] || styles.simulated} ${className}`}
    >
      {children}
    </span>
  );
}
