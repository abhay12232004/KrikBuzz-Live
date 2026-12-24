import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag } from '../components/ui/Tag.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { listMatchesApi } from '../services/matchService.js';
import { DEMO_MATCH_ID } from '../utils/constants.js';

export function HomePage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 5000);
    try {
      const data = await listMatchesApi();
      setMatches(data.matches || []);
    } catch {
      setError('Could not load matches.');
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-surface border border-border border-t-[3px] border-t-crimson rounded-[12px] p-5 lg:p-8 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Tag variant="simulated">Simulated match</Tag>
        </div>
        <h1 className="font-display text-[28px] lg:text-[36px] font-bold leading-[1.15] text-text">
          Follow every ball, call every over
        </h1>
        <p className="text-[16px] text-text-2 max-w-2xl">
          A simulated cricket match with live score, over predictions and fan chat.
        </p>
        <div>
          <Link
            to={`/match/${DEMO_MATCH_ID}`}
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[8px] bg-crimson hover:bg-crimson-hover text-text text-[15px] font-semibold"
          >
            Open live match
          </Link>
        </div>
      </section>

      <section aria-label="Matches" className="flex flex-col gap-3">
        <h2 className="font-display text-[22px] font-semibold text-text">Matches</h2>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface border border-border rounded-[12px] p-4 flex flex-col gap-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-5 w-40" />
            </div>
            <div className="bg-surface border border-border rounded-[12px] p-4 flex flex-col gap-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-5 w-40" />
            </div>
            {slow && (
              <p className="text-sm text-yellow md:col-span-2">
                The server is waking up. This can take a minute.
              </p>
            )}
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={load} />}

        {!loading && !error && matches.length === 0 && (
          <Card>
            <EmptyState title="No matches yet." />
          </Card>
        )}

        {!loading && !error && matches.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.map((m) => (
              <Link
                key={m.id}
                to={`/match/${m.id}`}
                className="bg-surface border border-border hover:border-border-strong rounded-[12px] p-4 lg:p-5 flex flex-col gap-3 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Tag variant={m.status === 'live' ? 'live' : 'paused'}>
                    {m.status === 'live' ? 'LIVE' : 'PAUSED'}
                  </Tag>
                  <Tag variant="simulated">Simulated match</Tag>
                </div>
                <div className="font-display text-[22px] font-semibold text-text">
                  {m.teams?.map((t) => t.name).join(' vs ') || m.title}
                </div>
                <div className="flex items-baseline gap-3 tabular-nums">
                  <span className="font-display text-[28px] font-bold text-yellow">
                    {m.score?.battingTeam} {m.score?.runs ?? 0}/{m.score?.wickets ?? 0}
                  </span>
                  <span className="text-sm text-text-2">Overs {m.score?.overs || '0.0'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <Card title="How over predictions work">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="p-3 rounded-[8px] bg-surface-2 border border-border">
            <div className="font-display text-[22px] font-bold text-yellow tabular-nums">
              10 points
            </div>
            <div className="text-text-2">Exact bucket match (0-5, 6-10 or 11+)</div>
          </div>
          <div className="p-3 rounded-[8px] bg-surface-2 border border-border">
            <div className="font-display text-[22px] font-bold text-text tabular-nums">
              3 points
            </div>
            <div className="text-text-2">Next-nearest bucket</div>
          </div>
          <div className="p-3 rounded-[8px] bg-surface-2 border border-border">
            <div className="font-display text-[22px] font-bold text-text-3 tabular-nums">
              0 points
            </div>
            <div className="text-text-2">Miss or incomplete void over</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
