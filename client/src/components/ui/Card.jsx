export function Card({ title, action, children, className = '' }) {
  return (
    <section
      className={`bg-surface border border-border rounded-[12px] p-4 lg:p-5 flex flex-col gap-3 ${className}`}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-2">
          {title && (
            <h2 className="font-display text-[20px] lg:text-[22px] font-semibold leading-[1.2] text-text">
              {title}
            </h2>
          )}
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
