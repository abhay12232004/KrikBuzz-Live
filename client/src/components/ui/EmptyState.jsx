import { Button } from './Button.jsx';

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="py-6 px-4 text-center flex flex-col items-center gap-2 text-text-2">
      <p className="text-[15px] font-medium text-text">{title}</p>
      {description && <p className="text-sm text-text-3">{description}</p>}
      {actionLabel && onAction && (
        <Button variant="secondary" onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
