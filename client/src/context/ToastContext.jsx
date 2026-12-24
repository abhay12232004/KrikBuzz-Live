import { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, variant = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      setTimeout(() => removeToast(id), 5000);
    },
    [removeToast]
  );

  const barClass = (variant) => {
    if (variant === 'badge') return 'border-l-yellow';
    if (variant === 'success') return 'border-l-success';
    if (variant === 'error') return 'border-l-error-text';
    return 'border-l-blue';
  };

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed right-4 bottom-20 md:bottom-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)]"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`bg-surface-2 text-text border border-border border-l-4 ${barClass(t.variant)} rounded-[8px] px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.4)] flex items-start justify-between gap-3 text-sm`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="text-text-3 hover:text-text shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
