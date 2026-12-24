import { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { BadgeHex } from '../components/achievements/BadgeHex.jsx';
import { fetchMeApi, fetchMyAchievementsApi } from '../services/authService.js';
import { formatDate } from '../utils/format.js';

export function AchievementsPage() {
  const [me, setMe] = useState(null);
  const [ach, setAch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, achData] = await Promise.all([fetchMeApi(), fetchMyAchievementsApi()]);
      setMe(meData);
      setAch(achData);
    } catch {
      setError('Could not load achievements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Skeleton className="h-64 w-full" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!ach) return null;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-[28px] lg:text-[36px] font-bold text-text">
        Achievements
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card>
          <span className="text-xs text-text-3 uppercase">Exact predictions</span>
          <span className="font-display text-[28px] font-bold text-yellow tabular-nums">
            {me?.stats?.exactCorrect ?? 0}
          </span>
        </Card>
        <Card>
          <span className="text-xs text-text-3 uppercase">Unlocked badges</span>
          <span className="font-display text-[28px] font-bold text-text tabular-nums">
            {ach.achievements.filter((a) => a.unlocked).length} / {ach.achievements.length}
          </span>
        </Card>
      </div>

      {ach.next && (
        <Card title={`Next: ${ach.next.title}`}>
          <ProgressBar
            value={ach.next.progress}
            max={ach.next.threshold}
            label={`${ach.next.progress} of ${ach.next.threshold} exact predictions`}
          />
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {ach.achievements.map((item) => (
          <Card key={item.code}>
            <div className="flex items-center gap-4">
              <BadgeHex code={item.code} unlocked={item.unlocked} />
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <h2 className="font-display text-[20px] font-semibold text-text">
                  {item.title}
                </h2>
                <p className="text-sm text-text-2 tabular-nums">
                  {item.threshold} exact predictions required
                </p>
                {item.unlocked ? (
                  <p className="text-xs text-success">
                    Unlocked on {formatDate(item.unlockedAt)}
                  </p>
                ) : (
                  <p className="text-xs text-text-3 tabular-nums">
                    {item.progress} / {item.threshold}
                  </p>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
