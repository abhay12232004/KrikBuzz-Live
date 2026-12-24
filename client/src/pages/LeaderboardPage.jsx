import { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { getLeaderboardApi } from '../services/matchService.js';
import { DEMO_MATCH_ID } from '../utils/constants.js';

export function LeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getLeaderboardApi(DEMO_MATCH_ID, 50);
      setRows(data.leaderboard || []);
      setMe(data.me || null);
    } catch {
      setError('Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-[28px] lg:text-[36px] font-bold text-text">
        Match leaderboard
      </h1>
      <Card>
        {loading && (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {!loading && error && <ErrorState message={error} onRetry={load} />}
        {!loading && !error && rows.length === 0 && (
          <EmptyState title="No points yet. Predict the next over." />
        )}
        {!loading && !error && rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border text-text-3">
                <tr>
                  <th className="py-2.5 px-2 font-semibold">Rank</th>
                  <th className="py-2.5 px-2 font-semibold">Fan</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Exact</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const isMe = me && row.userId === me.userId;
                  return (
                    <tr
                      key={row.userId}
                      className={isMe ? 'border-l-[3px] border-l-crimson bg-surface-2/40' : ''}
                    >
                      <td className="py-2.5 px-2">
                        <span
                          className={`inline-flex w-7 h-7 rounded-[4px] items-center justify-center font-bold tabular-nums text-xs ${
                            row.rank <= 3 ? 'bg-yellow text-bg' : 'bg-surface-2 text-text-2'
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-text font-medium">{row.name}</td>
                      <td className="py-2.5 px-2 text-right text-text-2 tabular-nums">
                        {row.exactCorrect}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-yellow tabular-nums">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
