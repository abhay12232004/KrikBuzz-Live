import { Tag } from '../ui/Tag.jsx';

export function CompactScore({ scoreboard, connState }) {
  if (!scoreboard) return null;
  const dot =
    connState === 'live'
      ? 'bg-success'
      : connState === 'replaying'
        ? 'bg-yellow'
        : 'bg-text-3';

  return (
    <div className="md:hidden sticky top-14 z-30 -mx-4 px-4 py-2 bg-surface/95 backdrop-blur border-b border-border flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 tabular-nums">
        <span className="font-display text-[20px] font-bold text-text">
          {scoreboard.battingTeam} {scoreboard.runs}/{scoreboard.wickets}
        </span>
        <span className="text-sm text-text-2">({scoreboard.overs})</span>
      </div>
      <div className="flex items-center gap-2">
        <Tag variant="simulated">Simulated</Tag>
        <span className={`w-2.5 h-2.5 rounded-full ${dot}`} aria-label={connState} />
      </div>
    </div>
  );
}
