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
      className="bg-surface border border-border border-t-[3px] border-t-crimson rounded-[12px] p-4 lg:p-5 pitch-header flex flex-col gap-4"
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-[18px] lg:text-[24px] font-semibold text-text leading-[1.2]">
              {battingName}
            </span>
            <span className="text-[12px] font-semibold text-yellow uppercase tracking-wide">
              Batting
            </span>
          </div>
          <motion.div
            key={`${scoreboard.runs}-${scoreboard.wickets}`}
            initial={{ backgroundColor: 'rgba(255, 201, 60, 0.28)' }}
            animate={{ backgroundColor: 'rgba(255, 201, 60, 0)' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="inline-block rounded-[4px] px-1 -mx-1 mt-1"
          >
            <span className="font-display text-[44px] lg:text-[64px] font-bold leading-none text-text tabular-nums">
              {scoreboard.runs}/{scoreboard.wickets}
            </span>
          </motion.div>
        </div>

        <div className="flex flex-col gap-1 md:text-center">
          <div className="font-display text-[22px] lg:text-[26px] font-semibold text-text tabular-nums">
            Overs {scoreboard.overs}
          </div>
          <div className="text-sm text-text-2 tabular-nums">
            CRR {Number(scoreboard.runRate || 0).toFixed(2)} ({scoreboard.legalBalls} legal balls)
          </div>
          {need !== null && (
            <div className="text-sm font-medium text-yellow tabular-nums">
              Target {scoreboard.target}: need {need} from {scoreboard.ballsRemaining} balls
            </div>
          )}
        </div>

        <div className="md:text-right">
          <div className="font-display text-[18px] lg:text-[24px] font-semibold text-text-2 leading-[1.2]">
            {bowlingName}
          </div>
          <div className="text-sm text-text-3 mt-1">Bowling</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-border text-sm">
        <div className="flex flex-col">
          <span className="text-text-3 text-xs font-medium uppercase">Striker</span>
          <span className="text-text font-semibold truncate">
            {scoreboard.striker?.name}{' '}
            <span className="text-yellow tabular-nums">
              {scoreboard.striker?.runs ?? 0} ({scoreboard.striker?.balls ?? 0})
            </span>
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-text-3 text-xs font-medium uppercase">Non-striker</span>
          <span className="text-text font-medium truncate">
            {scoreboard.nonStriker?.name}{' '}
            <span className="text-text-2 tabular-nums">
              {scoreboard.nonStriker?.runs ?? 0} ({scoreboard.nonStriker?.balls ?? 0})
            </span>
          </span>
        </div>
        <div className="flex flex-col sm:text-right">
          <span className="text-text-3 text-xs font-medium uppercase">Bowler</span>
          <span className="text-text font-medium truncate">
            {scoreboard.bowler?.name}{' '}
            <span className="text-text-2 tabular-nums">
              {scoreboard.bowler?.overs}-{scoreboard.bowler?.runs}-{scoreboard.bowler?.wickets}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
