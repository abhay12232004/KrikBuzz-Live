export function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[8px] font-body text-[15px] font-semibold leading-[1.2] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-crimson text-text hover:bg-crimson-hover',
    secondary: 'bg-transparent border border-border-strong text-text hover:bg-surface-2',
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
