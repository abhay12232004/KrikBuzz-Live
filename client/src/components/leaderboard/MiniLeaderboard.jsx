import { Link } from 'react-router-dom';
import { Card } from '../ui/Card.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';

export function MiniLeaderboard({ rows = [], me = null }) {
  const top5 = rows.slice(0, 5);
  const meOutside = me && !top5.some((r) => r.userId === me.userId);

  return (
    <Card
      title="Leaderboard"
      action={
        <Link to="/leaderboard" className="text-sm font-semibold text-blue-text hover:underline">
          View all
        </Link>
      }
    >
      {top5.length === 0 ? (
        <EmptyState title="No points yet. Predict the next over." />
      ) : (
        <ul className="flex flex-col divide-y divide-border text-sm">
          {top5.map((row) => {
            const isMe = me && row.userId === me.userId;
            return (
              <li
                key={row.userId}
                className={`py-2.5 flex items-center justify-between gap-2 ${
                  isMe ? 'border-l-[3px] border-l-crimson pl-2' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-[4px] flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                      row.rank <= 3 ? 'bg-yellow text-bg' : 'bg-surface-2 text-text-2'
                    }`}
                  >
                    {row.rank}
                  </span>
                  <span className="text-text font-medium truncate">{row.name}</span>
                </div>
                <span className="text-yellow font-semibold tabular-nums shrink-0">
                  {row.points} pts
                </span>
              </li>
            );
          })}
          {meOutside && (
            <li className="py-2.5 flex items-center justify-between gap-2 border-l-[3px] border-l-crimson pl-2 bg-surface-2/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-[4px] bg-surface-2 text-text-2 flex items-center justify-center text-xs font-bold tabular-nums shrink-0">
                  {me.rank}
                </span>
                <span className="text-text font-medium truncate">{me.name} (you)</span>
              </div>
              <span className="text-yellow font-semibold tabular-nums shrink-0">
                {me.points} pts
              </span>
            </li>
          )}
        </ul>
      )}
    </Card>
  );
}
