import { useId } from 'react';
import { AlertCircle } from 'lucide-react';

export function Input({ label, error, id: idProp, className = '', ...props }) {
  const generatedId = useId();
  const id = idProp || generatedId;
  const errId = `${id}-err`;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-text-2">
          {label}
        </label>
      )}
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={`h-[44px] px-3 rounded-[8px] bg-surface-2 border border-border-strong text-text text-[16px] placeholder:text-text-3 ${className}`}
        {...props}
      />
      {error && (
        <p id={errId} className="flex items-center gap-1.5 text-sm text-error-text" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
