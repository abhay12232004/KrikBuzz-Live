export function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role
  };
}

export function serializeBall(ball) {
  return {
    seq: ball.seq,
    matchId: ball.matchId,
    cycle: ball.cycle,
    innings: ball.innings,
    over: ball.over,
    label: ball.label,
    isLegal: Boolean(ball.isLegal),
    isFreeHit: Boolean(ball.isFreeHit),
    striker: { id: ball.strikerId, name: ball.strikerName },
    bowler: { id: ball.bowlerId, name: ball.bowlerName },
    runs: ball.runs,
    extraType: ball.extraType ?? null,
    wicket: ball.wicket
      ? {
          type: ball.wicket.type,
          playerOutId: ball.wicket.playerOutId,
          playerOutName: ball.wicket.playerOutName
        }
      : null,
    scoreAfter: ball.scoreAfter,
    commentary: {
      status: ball.commentary?.status || 'pending',
      text: ball.commentary?.text ?? null,
      source: ball.commentary?.source ?? null
    },
    createdAt: ball.createdAt instanceof Date ? ball.createdAt.toISOString() : ball.createdAt
  };
}

export function serializeChatMessage(msg) {
  return {
    id: String(msg._id),
    userId: String(msg.userId),
    name: msg.name,
    text: msg.text,
    createdAt: msg.createdAt instanceof Date ? msg.createdAt.toISOString() : msg.createdAt
  };
}

export function serializePrediction(pred) {
  return {
    id: String(pred._id),
    cycle: pred.cycle,
    innings: pred.innings,
    over: pred.over,
    bucket: pred.bucket,
    status: pred.status,
    points: pred.points ?? 0,
    exact: Boolean(pred.exact),
    scoredAt: pred.scoredAt ? (pred.scoredAt instanceof Date ? pred.scoredAt.toISOString() : pred.scoredAt) : null
  };
}
