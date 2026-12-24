export function Skeleton({ className = 'h-6 w-full' }) {
  return (
    <div
      className={`bg-surface-2 rounded-[8px] animate-pulse ${className}`}
      aria-hidden="true"
    />
  );
}
