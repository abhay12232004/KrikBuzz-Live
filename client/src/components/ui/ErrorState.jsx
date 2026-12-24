import { AlertCircle } from 'lucide-react';
import { Button } from './Button.jsx';

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div
      role="alert"
      className="py-5 px-4 rounded-[8px] bg-surface-2 border border-border flex flex-col items-center gap-3 text-center"
    >
      <div className="flex items-center gap-2 text-error-text text-sm font-medium">
        <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
