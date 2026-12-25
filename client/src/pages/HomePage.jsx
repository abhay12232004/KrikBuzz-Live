import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, Target, MessageSquare } from 'lucide-react';
import { Tag } from '../components/ui/Tag.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { listMatchesApi } from '../services/matchService.js';
import { DEMO_MATCH_ID } from '../utils/constants.js';

function PitchIllustration() {
  return (
    <svg
      viewBox="0 0 360 220"
      className="w-full max-w-[360px] h-auto shrink-0"
      role="img"
      aria-label="Flat vector illustration of a cricket pitch, stumps, and ball"
    >
      {/* Deep Aubergine ground and Ice Silver boundary lines */}
      <rect x="4" y="4" width="352" height="212" rx="10" fill="#13091A" stroke="#442D58" strokeWidth="1.5" />
      <ellipse cx="180" cy="110" rx="154" ry="88" fill="none" stroke="#442D58" strokeWidth="1.5" strokeDasharray="6 6" />
      <ellipse cx="180" cy="110" rx="106" ry="58" fill="none" stroke="#7E6894" strokeWidth="1" opacity="0.6" />

      {/* 22-yard pitch rectangle */}
      <rect x="78" y="84" width="204" height="52" rx="4" fill="#1E1029" stroke="#C6D2E0" strokeWidth="1.5" />

      {/* Left popping & bowling crease */}
      <line x1="108" y1="84" x2="108" y2="136" stroke="#EDF2F7" strokeWidth="2" />
      <line x1="94" y1="90" x2="94" y2="130" stroke="#EDF2F7" strokeWidth="1.5" />
      <line x1="86" y1="102" x2="86" y2="118" stroke="#FFB020" strokeWidth="2.5" strokeLinecap="round" />

      {/* Right popping & bowling crease */}
      <line x1="252" y1="84" x2="252" y2="136" stroke="#EDF2F7" strokeWidth="2" />
      <line x1="266" y1="90" x2="266" y2="130" stroke="#EDF2F7" strokeWidth="1.5" />
      <line x1="274" y1="102" x2="274" y2="118" stroke="#FFB020" strokeWidth="2.5" strokeLinecap="round" />

      {/* Delivery trajectory line in Marigold */}
      <path
        d="M108 110 Q 174 72, 234 106"
        fill="none"
        stroke="#FFB020"
        strokeWidth="3"
        strokeDasharray="6 5"
        strokeLinecap="round"
      />
      {/* Pitch bounce marker */}
      <circle cx="204" cy="96" r="4" fill="#EDF2F7" />

      {/* Cricket ball */}
      <circle cx="238" cy="108" r="16" fill="#FFB020" stroke="#EDF2F7" strokeWidth="1.5" />
      <path
        d="M227 97 C235 103, 241 113, 249 119"
        fill="none"
        stroke="#13091A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M230 94 C238 100, 244 110, 252 116"
        fill="none"
        stroke="#13091A"
        strokeWidth="1.2"
        strokeDasharray="2 2"
        strokeLinecap="round"
      />
    </svg>
  );
}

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
    <div className="flex flex-col gap-6 lg:gap-8">
      <section className="bg-surface border border-border border-t-[3px] border-t-yellow rounded-[12px] p-5 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Tag variant="live">LIVE</Tag>
              <Tag variant="simulated">Simulated match</Tag>
            </div>
            <h1 className="font-display text-[32px] lg:text-[44px] font-bold leading-[1.1] text-text">
              Follow every ball, call every over
            </h1>
            <p className="text-[16px] text-text-2 max-w-xl leading-relaxed">
              A simulated cricket match with live score, over predictions and fan chat.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={`/match/${DEMO_MATCH_ID}`}
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[8px] bg-yellow hover:bg-marigold-hover text-bg text-[15px] font-semibold transition-colors"
              >
                Open live match
              </Link>
              <Link
                to="/leaderboard"
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[8px] border border-border-strong hover:bg-surface-2 text-text text-[15px] font-semibold transition-colors"
              >
                View leaderboard
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <PitchIllustration />
          </div>
        </div>
      </section>

      <section aria-label="Matches" className="flex flex-col gap-3">
        <h2 className="font-display text-[22px] lg:text-[24px] font-semibold text-text">
          Matches
        </h2>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface border border-border rounded-[12px] p-5 flex flex-col gap-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-6 w-40" />
            </div>
            <div className="bg-surface border border-border rounded-[12px] p-5 flex flex-col gap-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-6 w-40" />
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
                className="bg-surface border border-border border-l-[3px] border-l-yellow hover:border-border-strong rounded-[12px] p-5 flex flex-col gap-3 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag variant={m.status === 'live' ? 'live' : 'paused'}>
                      {m.status === 'live' ? 'LIVE' : 'PAUSED'}
                    </Tag>
                    <Tag variant="simulated">Simulated match</Tag>
                  </div>
                  <span className="text-xs font-medium text-text-3 tabular-nums">
                    Seq {m.lastSeq ?? 0}
                  </span>
                </div>
                <div className="font-display text-[24px] font-semibold text-text leading-tight">
                  {m.teams?.map((t) => t.name).join(' vs ') || m.title}
                </div>
                <div className="flex items-baseline gap-3 tabular-nums pt-1">
                  <span className="font-display text-[32px] font-bold text-yellow leading-none">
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
          <div className="p-4 rounded-[8px] bg-surface-2 border border-border flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-[24px] font-bold text-yellow tabular-nums">
                10 points
              </span>
              <Target className="w-5 h-5 text-yellow" aria-hidden="true" />
            </div>
            <div className="text-text-2">Exact bucket match (0-5, 6-10 or 11+)</div>
          </div>
          <div className="p-4 rounded-[8px] bg-surface-2 border border-border flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-[24px] font-bold text-text tabular-nums">
                3 points
              </span>
              <Radio className="w-5 h-5 text-blue-text" aria-hidden="true" />
            </div>
            <div className="text-text-2">Next-nearest bucket</div>
          </div>
          <div className="p-4 rounded-[8px] bg-surface-2 border border-border flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-[24px] font-bold text-text-3 tabular-nums">
                0 points
              </span>
              <MessageSquare className="w-5 h-5 text-text-3" aria-hidden="true" />
            </div>
            <div className="text-text-2">Miss or incomplete void over</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
