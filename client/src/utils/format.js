export function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getBallChipInfo(ball) {
  if (!ball) return { label: '0', cls: 'bg-surface-2 text-text-3' };
  if (ball.wicket) {
    return { label: 'W', cls: 'bg-crimson text-text', highlight: true };
  }
  if (ball.extraType === 'wide') {
    const extra = Math.max(0, (ball.runs?.extras || 1) - 1);
    return {
      label: extra > 0 ? `Wd+${extra}` : 'Wd',
      cls: 'border border-yellow text-yellow bg-transparent text-xs'
    };
  }
  if (ball.extraType === 'noball') {
    const bat = ball.runs?.bat || 0;
    return {
      label: bat > 0 ? `Nb+${bat}` : 'Nb',
      cls: 'border border-yellow text-yellow bg-transparent text-xs'
    };
  }
  if (ball.extraType === 'bye') {
    return {
      label: `B${ball.runs?.extras || 0}`,
      cls: 'border border-border-strong text-text bg-transparent text-xs'
    };
  }
  if (ball.extraType === 'legbye') {
    return {
      label: `Lb${ball.runs?.extras || 0}`,
      cls: 'border border-border-strong text-text bg-transparent text-xs'
    };
  }
  const bat = ball.runs?.bat ?? 0;
  if (bat === 6) return { label: '6', cls: 'bg-yellow text-bg', highlight: true };
  if (bat === 4) return { label: '4', cls: 'bg-blue text-text', highlight: true };
  if (bat === 0) return { label: '0', cls: 'bg-surface-2 text-text-3' };
  return { label: String(bat), cls: 'bg-surface-2 text-text' };
}

export function describeBallFact(ball) {
  if (!ball) return '';
  const bowler = ball.bowler?.name || 'Bowler';
  const batter = ball.striker?.name || 'Batter';
  if (ball.wicket) {
    const wType = String(ball.wicket.type || 'out').replace('_', ' ');
    return `${bowler} to ${batter}, WICKET (${wType})`;
  }
  if (ball.extraType === 'wide') {
    return `${bowler} to ${batter}, wide (${ball.runs?.total || 1} extra)`;
  }
  if (ball.extraType === 'noball') {
    return `${bowler} to ${batter}, no-ball (${ball.runs?.total || 1} runs)`;
  }
  if (ball.extraType === 'bye') {
    return `${bowler} to ${batter}, ${ball.runs?.extras || 0} bye`;
  }
  if (ball.extraType === 'legbye') {
    return `${bowler} to ${batter}, ${ball.runs?.extras || 0} leg bye`;
  }
  const bat = ball.runs?.bat ?? 0;
  if (bat === 6) return `${bowler} to ${batter}, SIX`;
  if (bat === 4) return `${bowler} to ${batter}, FOUR`;
  if (bat === 0) return `${bowler} to ${batter}, dot ball`;
  return `${bowler} to ${batter}, ${bat} ${bat === 1 ? 'run' : 'runs'}`;
}

export function getTeamName(teams, code) {
  const found = (teams || []).find((t) => t.code === code);
  return found ? found.name : code || '';
}
