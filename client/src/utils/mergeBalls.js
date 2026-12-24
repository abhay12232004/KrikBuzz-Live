export function mergeBalls(existingMap, incomingList) {
  const next = new Map(existingMap);
  for (const ball of incomingList || []) {
    if (!ball || typeof ball.seq !== 'number') continue;
    const prev = next.get(ball.seq);
    if (!prev) {
      next.set(ball.seq, ball);
    } else {
      // Preserve ready commentary if incoming ball is still pending
      const commentary =
        ball.commentary?.status === 'ready'
          ? ball.commentary
          : prev.commentary?.status === 'ready'
            ? prev.commentary
            : ball.commentary || prev.commentary;
      next.set(ball.seq, { ...prev, ...ball, commentary });
    }
  }
  return next;
}

export function computeLastContiguous(ballsMap, fallback = 0) {
  const seqs = [...ballsMap.keys()].sort((a, b) => a - b);
  if (seqs.length === 0) return fallback;
  let last = seqs[0];
  for (let i = 1; i < seqs.length; i += 1) {
    if (seqs[i] === last + 1) {
      last = seqs[i];
    } else {
      break;
    }
  }
  return Math.max(fallback, last);
}

export function getHighestScoreBall(ballsMap) {
  let best = null;
  for (const b of ballsMap.values()) {
    if (!best || b.seq > best.seq) best = b;
  }
  return best;
}
