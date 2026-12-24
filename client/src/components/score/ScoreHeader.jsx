import { motion } from 'framer-motion';
import { Tag } from '../ui/Tag.jsx';
import { ConnectionStatus } from './ConnectionStatus.jsx';
import { getTeamName } from '../../utils/format.js';

export function ScoreHeader({
  match,
  scoreboard,
  connState,
  retryInSec,
  lastUpdatedAt,
  onRetry
}) {
  if (!match || !scoreboard) return null;

  const battingName = getTeamName(match.teams, scoreboard.battingTeam);
  const bowlingName = getTeamName(match.teams, scoreboard.bowlingTeam);
  const isLive = match.status === 'live';
  const need =
    scoreboard.innings === 2 && scoreboard.target != null
      ? Math.max(0, scoreboard.target - scoreboard.runs)
      : null;

  return (
    <section
      aria-label="Live scoreboard"
      className="bg-surface border border-border border-t-[3px] border-t-crimson rounded-[12px] p-4 lg:p-6 pitch-header flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Tag variant={isLive ? 'live' : 'paused'}>{isLive ? 'LIVE' : 'PAUSED'}</Tag>
          <Tag variant="simulated">Simulated match</Tag>
          <span className="text-sm text-text-2 tabular-nums">
            Cycle {scoreboard.cycle}, Innings {scoreboard.innings}
          </span>
        </div>
        {connState === 'live' || connState === 'connecting' || connState === 'replaying' ? (
          <ConnectionStatus
            connState={connState}
            retryInSec={retryInSec}
            lastUpdatedAt={lastUpdatedAt}
            onRetry={onRetry}
          />
        ) : null}
      </div>

      {(connState === 'reconnecting' || connState === 'offline') && (
        <ConnectionStatus
          connState={connState}
          retryInSec={retryInSec}
          lastUpdatedAt={lastUpdatedAt}
          onRetry={onRetry}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5">
          <div className="flex items-center gap-2">
            <span className="font-display text-[20px] lg:text-[26px] font-semibold text-text leading-[1.2]">
              {battingName}
            </span>
            <span className="text-[11px] font-semibold text-yellow uppercase tracking-wider border border-yellow rounded-[4px] px-1.5 py-[1px]">
              Batting
            </span>
          </div>
          <motion.div
            key={`${scoreboard.runs}-${scoreboard.wickets}`}
            initial={{ backgroundColor: 'rgba(255, 201, 60, 0.28)' }}
            animate={{ backgroundColor: 'rgba(255, 201, 60, 0)' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="inline-block rounded-[6px] px-1.5 -mx-1.5 mt-1"
          >
            <span className="font-display text-[52px] lg:text-[72px] font-bold leading-none text-text tabular-nums">
              {scoreboard.runs}/{scoreboard.wickets}
            </span>
          </motion.div>
        </div>

        <div className="md:col-span-4 flex flex-col gap-1 md:text-center md:border-x md:border-border md:px-4">
          <div className="font-display text-[24px] lg:text-[30px] font-bold text-text tabular-nums leading-tight">
            Overs {scoreboard.overs}
          </div>
          <div className="text-sm text-text-2 tabular-nums">
            CRR <span className="text-text font-semibold">{Number(scoreboard.runRate || 0).toFixed(2)}</span>
            {' '}({scoreboard.legalBalls} legal balls)
          </div>
          {need !== null && (
            <div className="text-sm font-semibold text-yellow tabular-nums mt-0.5">
              Target {scoreboard.target}: need {need} from {scoreboard.ballsRemaining} balls
            </div>
          )}
        </div>

        <div className="md:col-span-3 md:text-right">
          <div className="font-display text-[20px] lg:text-[24px] font-semibold text-text-2 leading-[1.2]">
            {bowlingName}
          </div>
          <div className="text-xs font-medium text-text-3 uppercase tracking-wide mt-1">
            Bowling
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
        <div className="rounded-[8px] bg-surface-2/80 border border-border px-3 py-2.5 flex flex-col gap-0.5">
          <span className="text-text-3 text-[11px] font-semibold uppercase tracking-wide">
            Striker
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-text text-sm font-semibold truncate">
              {scoreboard.striker?.name}
            </span>
            <span className="text-yellow text-sm font-bold tabular-nums shrink-0">
              {scoreboard.striker?.runs ?? 0} ({scoreboard.striker?.balls ?? 0})
            </span>
          </div>
        </div>

        <div className="rounded-[8px] bg-surface-2/60 border border-border px-3 py-2.5 flex flex-col gap-0.5">
          <span className="text-text-3 text-[11px] font-semibold uppercase tracking-wide">
            Non-striker
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-text text-sm font-medium truncate">
              {scoreboard.nonStriker?.name}
            </span>
            <span className="text-text-2 text-sm font-semibold tabular-nums shrink-0">
              {scoreboard.nonStriker?.runs ?? 0} ({scoreboard.nonStriker?.balls ?? 0})
            </span>
          </div>
        </div>

        <div className="rounded-[8px] bg-surface-2/60 border border-border px-3 py-2.5 flex flex-col gap-0.5">
          <span className="text-text-3 text-[11px] font-semibold uppercase tracking-wide">
            Bowler
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-text text-sm font-medium truncate">
              {scoreboard.bowler?.name}
            </span>
            <span className="text-blue-text text-sm font-semibold tabular-nums shrink-0">
              {scoreboard.bowler?.overs}-{scoreboard.bowler?.runs}-{scoreboard.bowler?.wickets}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
