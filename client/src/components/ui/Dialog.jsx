import { useEffect, useRef } from 'react';
import { Button } from './Button.jsx';

export function Dialog({ open, title, description, confirmLabel = 'Confirm', onConfirm, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={onCancel}
      className="bg-surface text-text border border-border rounded-[12px] p-5 max-w-md w-[calc(100%-2rem)] shadow-[0_16px_48px_rgba(0,0,0,0.55)] backdrop:bg-black/60"
    >
      <h2 className="font-display text-[22px] font-semibold text-text mb-2">{title}</h2>
      {description && <p className="text-sm text-text-2 mb-5">{description}</p>}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
