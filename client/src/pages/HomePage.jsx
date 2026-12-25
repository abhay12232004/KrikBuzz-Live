import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, Radio, Target, MessageSquare } from 'lucide-react';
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
      viewBox="0 0 380 236"
      className="w-full max-w-[380px] h-auto shrink-0"
      role="img"
      aria-label="Flat vector illustration of a cricket pitch, stumps, and ball"
    >
      {/* Subtle Deep Aubergine frame with Ice Silver hairlines */}
      <rect x="4" y="4" width="372" height="228" rx="12" fill="#160514" fillOpacity="0.88" stroke="#54214C" strokeWidth="1.5" />
      <line x1="95" y1="4" x2="95" y2="232" stroke="#DDE3E8" strokeWidth="0.6" opacity="0.12" />
      <line x1="190" y1="4" x2="190" y2="232" stroke="#DDE3E8" strokeWidth="0.6" opacity="0.12" />
      <line x1="285" y1="4" x2="285" y2="232" stroke="#DDE3E8" strokeWidth="0.6" opacity="0.12" />

      {/* Outer & 30-yard field rings */}
      <ellipse cx="190" cy="118" rx="162" ry="92" fill="none" stroke="#8B5A83" strokeWidth="1.2" strokeDasharray="5 5" opacity="0.7" />
      <ellipse cx="190" cy="118" rx="112" ry="62" fill="none" stroke="#8B5A83" strokeWidth="1" opacity="0.45" />

      {/* 22-yard pitch */}
      <rect x="82" y="90" width="216" height="56" rx="4" fill="#3A0F34" fillOpacity="0.85" stroke="#DDE3E8" strokeWidth="1.4" />

      {/* Left crease & Marigold stumps */}
      <line x1="114" y1="90" x2="114" y2="146" stroke="#DDE3E8" strokeWidth="1.8" />
      <line x1="98" y1="96" x2="98" y2="140" stroke="#DDE3E8" strokeWidth="1.3" opacity="0.85" />
      <line x1="90" y1="108" x2="90" y2="128" stroke="#EAAA00" strokeWidth="2.5" strokeLinecap="round" />

      {/* Right crease & Marigold stumps */}
      <line x1="266" y1="90" x2="266" y2="146" stroke="#DDE3E8" strokeWidth="1.8" />
      <line x1="282" y1="96" x2="282" y2="140" stroke="#DDE3E8" strokeWidth="1.3" opacity="0.85" />
      <line x1="290" y1="108" x2="290" y2="128" stroke="#EAAA00" strokeWidth="2.5" strokeLinecap="round" />

      {/* Delivery arc in Marigold */}
      <path
        d="M114 118 Q 182 76, 246 114"
        fill="none"
        stroke="#EAAA00"
        strokeWidth="2.8"
        strokeDasharray="6 5"
        strokeLinecap="round"
      />
      <circle cx="212" cy="102" r="4" fill="#DDE3E8" />

      {/* Cricket ball */}
      <circle cx="250" cy="116" r="17" fill="#EAAA00" stroke="#DDE3E8" strokeWidth="1.5" />
      <path
        d="M238 104 C247 111, 253 121, 262 128"
        fill="none"
        stroke="#3A0F34"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M241 101 C250 108, 256 118, 265 125"
        fill="none"
        stroke="#3A0F34"
        strokeWidth="1.2"
        strokeDasharray="2 2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BatterBackdropSvg() {
  return (
    <svg
      viewBox="0 0 180 150"
      aria-hidden="true"
      className="pointer-events-none absolute right-2 bottom-0 h-full w-auto opacity-30"
    >
      <defs>
        <radialGradient id="cardGlow" cx="75%" cy="60%" r="65%">
          <stop offset="0%" stopColor="#DDE3E8" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#8B337A" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#160514" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="180" height="150" fill="url(#cardGlow)" />
      {/* Vector batter silhouette */}
      <g fill="#160514" stroke="#EAAA00" strokeOpacity="0.35" strokeWidth="1">
        <circle cx="118" cy="44" r="9" />
        <path d="M106 58 L130 56 L136 86 L124 94 L128 134 L118 134 L114 98 L104 134 L94 134 L102 90 Z" />
        <path d="M108 62 L84 44 L90 38 L114 56 Z" />
        <rect x="64" y="18" width="6" height="34" rx="2" transform="rotate(-38 64 18)" fill="#EAAA00" fillOpacity="0.7" />
      </g>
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
    <div className="flex flex-col gap-8 lg:gap-10">
      <section className="relative overflow-hidden bg-surface/80 backdrop-blur-md editorial-grid border card-marigold-glow rounded-[12px] p-6 lg:p-10">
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
            <PitchIllustration />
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
            {matches.map((m) => (
              <Link
                key={m.id}
                to={`/match/${m.id}`}
                className="relative overflow-hidden group bg-surface/85 backdrop-blur-md border card-marigold-glow hover:bg-surface-2/60 rounded-[12px] p-5 lg:p-6 flex flex-col gap-3.5 transition-all duration-200"
              >
                <BatterBackdropSvg />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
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
                <div className="relative z-10 font-display text-[24px] lg:text-[26px] font-semibold tracking-[-0.01em] text-text leading-tight">
                  {m.teams?.map((t) => t.name).join(' vs ') || m.title}
                </div>
                <div className="relative z-10 flex items-baseline gap-3 tabular-nums pt-1">
                  <span className="font-display text-[36px] font-bold text-yellow leading-none">
                    {m.score?.battingTeam} {m.score?.runs ?? 0}/{m.score?.wickets ?? 0}
                  </span>
                  <span className="text-sm text-text-2">Overs {m.score?.overs || '0.0'}</span>
                </div>
              </Link>
            ))}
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
