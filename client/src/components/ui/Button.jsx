export function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] font-body text-[15px] font-semibold leading-[1.2] transition-all duration-150 ease-out active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100';

  const variants = {
    primary:
      'bg-yellow text-bg hover:bg-marigold-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]',
    secondary:
      'bg-surface-2/60 border border-border-strong text-text hover:bg-surface-2 hover:border-text-2',
    text: 'bg-transparent text-blue-text hover:underline min-h-[44px] px-2'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
