import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { fetchMeApi, fetchMyAchievementsApi } from '../services/authService.js';
import { DEMO_MATCH_ID } from '../utils/constants.js';

export function ProfilePage() {
  const [data, setData] = useState(null);
  const [ach, setAch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [me, achievements] = await Promise.all([fetchMeApi(), fetchMyAchievementsApi()]);
      setData(me);
      setAch(achievements);
    } catch {
      setError('Could not load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const { user, stats, title, history } = data;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface border border-border rounded-[12px] p-5 flex items-center gap-4">
        <div
          className="w-14 h-14 rounded-[8px] bg-surface-2 border border-border flex items-center justify-center font-display text-[28px] font-bold text-yellow uppercase shrink-0"
          aria-hidden="true"
        >
          {(user.name || 'F')[0]}
        </div>
        <div>
          <h1 className="font-display text-[28px] font-bold text-text leading-tight">
            {user.name}
          </h1>
          <p className="text-sm text-yellow font-medium">{title}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <span className="text-xs text-text-3 uppercase">Predictions</span>
          <span className="font-display text-[28px] font-bold text-text tabular-nums">
            {stats.totalPredictions}
          </span>
        </Card>
        <Card>
          <span className="text-xs text-text-3 uppercase">Exact</span>
          <span className="font-display text-[28px] font-bold text-yellow tabular-nums">
            {stats.exactCorrect}
          </span>
        </Card>
        <Card>
          <span className="text-xs text-text-3 uppercase">Accuracy</span>
          <span className="font-display text-[28px] font-bold text-text tabular-nums">
            {stats.accuracy}%
          </span>
        </Card>
        <Card>
          <span className="text-xs text-text-3 uppercase">Points</span>
          <span className="font-display text-[28px] font-bold text-yellow tabular-nums">
            {stats.totalPoints}
          </span>
        </Card>
      </div>

      {ach?.next && (
        <Card title={`Next badge: ${ach.next.title}`}>
          <ProgressBar
            value={ach.next.progress}
            max={ach.next.threshold}
            label={`${ach.next.progress} of ${ach.next.threshold} exact predictions`}
          />
        </Card>
      )}

      <Card title="Recent predictions">
        {history.length === 0 ? (
          <EmptyState
            title="Make your first prediction."
            description="Open the live match to call the next over."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border text-text-3">
                <tr>
                  <th className="py-2 px-2">Over</th>
                  <th className="py-2 px-2">Pick</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 px-2 tabular-nums">
                      C{h.cycle} I{h.innings} O{h.over}
                    </td>
                    <td className="py-2 px-2 tabular-nums">{h.bucket}</td>
                    <td className="py-2 px-2 capitalize text-text-2">{h.status}</td>
                    <td className="py-2 px-2 text-right font-semibold text-yellow tabular-nums">
                      {h.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pt-2">
          <Link to={`/match/${DEMO_MATCH_ID}`} className="text-sm font-semibold text-blue-text hover:underline">
            Go to live match
          </Link>
        </div>
      </Card>
    </div>
  );
}
