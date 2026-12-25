export function Card({ title, action, accent = false, children, className = '' }) {
  return (
    <section
      className={`bg-surface/80 backdrop-blur-md surface-elevated border border-border rounded-[12px] p-5 lg:p-6 flex flex-col gap-4 ${className}`}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 pb-2 border-b border-border/60">
          {title && (
            <h2 className="font-display text-[20px] lg:text-[22px] font-semibold tracking-[-0.01em] leading-[1.2] text-text inline-flex items-center gap-2.5">
              {accent && (
                <span className="w-[3px] h-5 bg-yellow rounded-[2px] shrink-0" aria-hidden="true" />
              )}
              <span>{title}</span>
            </h2>
          )}
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
