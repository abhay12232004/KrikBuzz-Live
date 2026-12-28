import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, Radio, Target, MessageSquare } from 'lucide-react';
import { Tag } from '../components/ui/Tag.jsx';
import { Card } from '../components/ui/Card.jsx';
import { TeamCrest } from '../components/ui/TeamCrest.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { listMatchesApi } from '../services/matchService.js';
import { DEMO_MATCH_ID } from '../utils/constants.js';

function HeroArtwork() {
  return (
    <div className="relative w-full max-w-[440px] aspect-video rounded-[12px] overflow-hidden border border-yellow/40 shadow-[0_8px_28px_rgba(0,0,0,0.45)] bg-bg shrink-0">
      <img
        src="/hero-stadium.jpg"
        alt="Night cricket stadium pitch and golden delivery under floodlights"
        width="880"
        height="495"
        decoding="async"
        fetchPriority="high"
        className="w-full h-full object-cover block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(20,5,18,0.65)]"
      />
    </div>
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
    <div className="flex flex-col gap-8 lg:gap-10">
      <section className="relative overflow-hidden bg-surface/94 editorial-grid border card-marigold-glow rounded-[12px] p-6 lg:p-10">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Tag variant="live" liveDot>
                LIVE
              </Tag>
              <Tag variant="simulated">Simulated match</Tag>
            </div>
            <h1 className="font-display text-[36px] lg:text-[54px] font-bold tracking-[-0.02em] leading-[1.06] text-text">
              Follow <span className="text-yellow">every ball</span>, call every over
            </h1>
            <p className="text-[16px] lg:text-[17px] text-text-2 max-w-xl leading-relaxed">
              A simulated cricket match with live score, over predictions and fan chat.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={`/match/${DEMO_MATCH_ID}`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-yellow hover:bg-marigold-hover text-bg text-[15px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] transition-all duration-150 active:scale-[0.98]"
              >
                <span>Open live match</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/leaderboard"
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[8px] bg-surface-2/70 border border-border-strong hover:bg-surface-2 hover:border-text-2 text-text text-[15px] font-semibold transition-all duration-150 active:scale-[0.98]"
              >
                View leaderboard
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <HeroArtwork />
          </div>
        </div>
      </section>

      <section aria-label="Matches" className="flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
          <h2 className="font-display text-[22px] lg:text-[26px] font-semibold tracking-[-0.01em] text-text inline-flex items-center gap-2.5">
            <span className="w-[3px] h-5 bg-yellow rounded-[2px]" aria-hidden="true" />
            <span>Matches</span>
          </h2>
          <span className="text-[11px] uppercase tracking-[0.08em] text-text-3 font-semibold inline-flex items-center gap-1.5">
            <span>Broadcast Feed</span>
            <Radio className="w-3.5 h-3.5 text-yellow" aria-hidden="true" />
          </span>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {matches.map((m) => {
              const teamA = m.teams?.[0] || { code: 'MUM', name: 'Mumbai Monsoons' };
              const teamB = m.teams?.[1] || { code: 'DEL', name: 'Delhi Comets' };
              return (
                <Link
                  key={m.id}
                  to={`/match/${m.id}`}
                  className="relative overflow-hidden group bg-surface/94 border card-marigold-glow hover:bg-surface-2/80 rounded-[12px] p-5 lg:p-6 flex flex-col gap-4 transition-colors duration-200"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Tag variant={m.status === 'live' ? 'live' : 'paused'} liveDot={m.status === 'live'}>
                        {m.status === 'live' ? 'LIVE' : 'PAUSED'}
                      </Tag>
                      <Tag variant="simulated">Simulated match</Tag>
                    </div>
                    <span className="text-xs font-semibold text-text-2 tabular-nums inline-flex items-center gap-1">
                      Seq {m.lastSeq ?? 0}
                      <ArrowUpRight className="w-3.5 h-3.5 text-yellow" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2">
                      <TeamCrest code={teamA.code} size="md" />
                      <span className="font-display text-[20px] lg:text-[22px] font-semibold text-text leading-tight">
                        {teamA.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-text-3 px-1.5 py-0.5 rounded-[4px] bg-surface-2 border border-border">
                      vs
                    </span>
                    <div className="inline-flex items-center gap-2">
                      <TeamCrest code={teamB.code} size="md" />
                      <span className="font-display text-[20px] lg:text-[22px] font-semibold text-text leading-tight">
                        {teamB.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-3 tabular-nums pt-1 border-t border-border/60">
                    <span className="font-display text-[36px] font-bold text-yellow leading-none">
                      {m.score?.battingTeam} {m.score?.runs ?? 0}/{m.score?.wickets ?? 0}
                    </span>
                    <span className="text-sm text-text-2">Overs {m.score?.overs || '0.0'}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <Card
        title="How over predictions work"
        accent
        action={
          <span className="text-[11px] uppercase tracking-[0.08em] text-yellow font-semibold inline-flex items-center gap-1">
            <span>Scoring Rules</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-[8px] bg-surface-2 surface-elevated border border-border flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-[26px] font-bold text-yellow tabular-nums leading-none">
                10 points
              </span>
              <Target className="w-5 h-5 text-yellow" aria-hidden="true" />
            </div>
            <div className="text-text-2">Exact bucket match (0-5, 6-10 or 11+)</div>
          </div>
          <div className="p-4 rounded-[8px] bg-surface-2/70 surface-elevated border border-border flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-[26px] font-bold text-text tabular-nums leading-none">
                3 points
              </span>
              <Radio className="w-5 h-5 text-text-2" aria-hidden="true" />
            </div>
            <div className="text-text-2">Next-nearest bucket</div>
          </div>
          <div className="p-4 rounded-[8px] bg-surface-2/50 surface-elevated border border-border flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-[26px] font-bold text-text-3 tabular-nums leading-none">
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
