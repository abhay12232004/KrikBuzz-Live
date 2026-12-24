import { Button } from '../ui/Button.jsx';
import { formatTime } from '../../utils/format.js';

export function ConnectionStatus({ connState, retryInSec, lastUpdatedAt, onRetry }) {
  if (connState === 'live') {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-text-2">
        <span className="w-2.5 h-2.5 rounded-full bg-success inline-block" aria-hidden="true" />
        <span>Live</span>
      </div>
    );
  }

  if (connState === 'connecting') {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-text-3">
        <span className="w-2.5 h-2.5 rounded-full bg-text-3 inline-block" aria-hidden="true" />
        <span>Connecting</span>
      </div>
    );
  }

  if (connState === 'replaying') {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-yellow">
        <span className="w-2.5 h-2.5 rounded-full bg-yellow inline-block" aria-hidden="true" />
        <span>Catching up</span>
      </div>
    );
  }

  if (connState === 'offline') {
    return (
      <div
        role="status"
        className="w-full rounded-[8px] bg-surface-2 border border-yellow px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
      >
        <span className="text-yellow font-medium">
          You are offline. The score will catch up when you reconnect.
        </span>
        {lastUpdatedAt && (
          <span className="text-text-3 tabular-nums">Last updated {formatTime(lastUpdatedAt)}</span>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      className="w-full rounded-[8px] bg-surface-2 border border-yellow px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
        <span className="text-yellow font-medium">
          Connection lost. Reconnecting{retryInSec > 0 ? ` in ${retryInSec}s` : '...'}
        </span>
        {lastUpdatedAt && (
          <span className="text-text-3 tabular-nums">Last updated {formatTime(lastUpdatedAt)}</span>
        )}
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="min-h-[36px] px-3 text-sm">
          Retry now
        </Button>
      )}
    </div>
  );
}
