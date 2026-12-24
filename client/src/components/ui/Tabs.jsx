import { useRef } from 'react';

export function Tabs({ tabs, activeId, onChange, label = 'Match sections' }) {
  const refs = useRef([]);

  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % tabs.length;
      onChange(tabs[next].id);
      refs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + tabs.length) % tabs.length;
      onChange(tabs[prev].id);
      refs.current[prev]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex border-b border-border overflow-x-auto"
    >
      {tabs.map((tab, idx) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative min-h-[44px] px-3 flex-1 whitespace-nowrap text-[15px] font-semibold transition-colors cursor-pointer ${
              selected
                ? 'text-text border-b-[3px] border-yellow'
                : 'text-text-2 hover:text-text border-b-[3px] border-transparent'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {tab.label}
              {tab.dot && (
                <span
                  className="inline-block w-2 h-2 rounded-full bg-yellow"
                  aria-label="New prediction window"
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
