const DOT_LINES = [
  '{bowler} keeps it tight and {batter} defends solidly. Dot ball.',
  'Good line from {bowler}. No run taken by {batter}.',
  '{batter} plays {bowler} straight back to the bowler. No run.'
];

const ONE_LINES = [
  '{batter} works {bowler} into the gap for a single.',
  'Calm tap from {batter} off {bowler} to rotate the strike.',
  'One run added as {batter} pushes {bowler} into space.'
];

const TWO_LINES = [
  '{batter} places {bowler} nicely and comes back for two.',
  'Good running by {batter} off {bowler} for a couple of runs.',
  'Two runs taken as {batter} finds open space against {bowler}.'
];

const THREE_LINES = [
  '{batter} times {bowler} well and runs three hard runs.',
  'Three runs to {batter} off {bowler} with crisp running.',
  '{batter} pushes {bowler} deep and picks up three.'
];

const FOUR_LINES = [
  '{batter} finds the boundary off {bowler}. Four runs.',
  'Crisp strike from {batter} against {bowler} for four.',
  '{bowler} misses the mark and {batter} dispatches it for four.'
];

const SIX_LINES = [
  '{batter} launches {bowler} all the way for six.',
  'Massive hit from {batter} off {bowler}. Six runs.',
  '{batter} clears the rope cleanly against {bowler}. Six.'
];

const WICKET_LINES = [
  'Wicket. {playerOut} is {wicketType} off {bowler}.',
  'Big breakthrough by {bowler}. {playerOut} departs, {wicketType}.',
  '{bowler} strikes and removes {playerOut} ({wicketType}).'
];

const WIDE_LINES = [
  'Wide ball from {bowler}. Extra run to the batting side.',
  '{bowler} drifts outside the line. Called a wide.',
  'Wayward delivery by {bowler}, signaled wide.'
];

const NOBALL_LINES = [
  'No-ball by {bowler}. Free hit coming up next.',
  '{bowler} oversteps. That is a no-ball and a free hit follows.',
  'Extra run and a free hit earned after the no-ball from {bowler}.'
];

const LEG_BYE_LINES = [
  'Leg bye taken off {bowler} by {batter}.',
  'Ball deflects off {batter} for a leg bye off {bowler}.',
  'Extras added with a leg bye from {bowler}.'
];

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_m, k) => (vars[k] ?? ''));
}

export function buildTemplateCommentary(ball) {
  const idx = Math.abs(Number(ball.seq || 0));
  const vars = {
    batter: ball.strikerName || ball.striker?.name || 'The batter',
    bowler: ball.bowlerName || ball.bowler?.name || 'The bowler',
    playerOut: ball.wicket?.playerOutName || ball.strikerName || 'The batter',
    wicketType: String(ball.wicket?.type || 'out').replace('_', ' ')
  };

  if (ball.wicket) {
    return fill(WICKET_LINES[idx % WICKET_LINES.length], vars);
  }
  if (ball.extraType === 'wide') {
    return fill(WIDE_LINES[idx % WIDE_LINES.length], vars);
  }
  if (ball.extraType === 'noball') {
    return fill(NOBALL_LINES[idx % NOBALL_LINES.length], vars);
  }
  if (ball.extraType === 'bye' || ball.extraType === 'legbye') {
    return fill(LEG_BYE_LINES[idx % LEG_BYE_LINES.length], vars);
  }
  const batRuns = ball.runs?.bat ?? 0;
  if (batRuns === 6) return fill(SIX_LINES[idx % SIX_LINES.length], vars);
  if (batRuns === 4) return fill(FOUR_LINES[idx % FOUR_LINES.length], vars);
  if (batRuns === 3) return fill(THREE_LINES[idx % THREE_LINES.length], vars);
  if (batRuns === 2) return fill(TWO_LINES[idx % TWO_LINES.length], vars);
  if (batRuns === 1) return fill(ONE_LINES[idx % ONE_LINES.length], vars);
  return fill(DOT_LINES[idx % DOT_LINES.length], vars);
}
