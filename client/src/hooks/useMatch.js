import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getBallsBeforeApi,
  getBallsSinceApi,
  getChatApi,
  getLeaderboardApi,
  getMatchApi,
  getMyPredictionsApi,
  getSummariesApi
} from '../services/matchService.js';
import { mergeBalls } from '../utils/mergeBalls.js';
import { useMatchSocket } from './useMatchSocket.js';
import { useToast } from '../context/ToastContext.jsx';

export function useMatch(matchId, isAuthenticated) {
  const { addToast } = useToast();
  const [match, setMatch] = useState(null);
  const [scoreboard, setScoreboard] = useState(null);
  const [ballsMap, setBallsMap] = useState(() => new Map());
  const [initialSeq, setInitialSeq] = useState(0);
  const [predictionWindow, setPredictionWindow] = useState(null);
  const [myPredictions, setMyPredictions] = useState([]);
  const [lastResult, setLastResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardMe, setLeaderboardMe] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [newWindowPulse, setNewWindowPulse] = useState(false);

  const pendingCommentaryRef = useRef(new Map());

  const loadAuxiliary = useCallback(async () => {
    try {
      const tasks = [
        getLeaderboardApi(matchId, 10),
        getChatApi(matchId),
        getSummariesApi(matchId)
      ];
      if (isAuthenticated) {
        tasks.push(getMyPredictionsApi(matchId).catch(() => null));
      }
      const [lb, chat, sums, mine] = await Promise.all(tasks);
      setLeaderboard(lb.leaderboard || []);
      setLeaderboardMe(lb.me || null);
      setChatMessages(chat.messages || []);
      setSummaries(sums.summaries || []);
      if (mine?.predictions) setMyPredictions(mine.predictions);
    } catch {
      // auxiliary failures should not break live score
    }
  }, [matchId, isAuthenticated]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    // Fire auxiliary requests in parallel with core match load; never block scoreboard/WS on them
    const auxPromise = loadAuxiliary();
    try {
      const data = await getMatchApi(matchId);
      setMatch(data.match);
      setScoreboard(data.scoreboard);
      setPredictionWindow(data.predictionWindow || null);
      setInitialSeq(data.lastSeq || 0);
      const map = mergeBalls(new Map(), data.recentBalls || []);
      setBallsMap(map);
      setHasOlder((data.recentBalls || []).length >= 30);
    } catch {
      setError('Could not load match data.');
    } finally {
      setLoading(false);
    }
    await auxPromise;
  }, [matchId, loadAuxiliary]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleWsEvent = useCallback(
    (msg) => {
      if (msg.type === 'ball' && msg.ball) {
        const b = msg.ball;
        const held = pendingCommentaryRef.current.get(b.seq);
        if (held) {
          b.commentary = { status: 'ready', text: held.text, source: held.source };
          pendingCommentaryRef.current.delete(b.seq);
        }
        setBallsMap((prev) => mergeBalls(prev, [b]));
        if (b.scoreAfter) setScoreboard(b.scoreAfter);

        // Screen reader announcements for key moments only
        if (b.wicket) {
          setAnnouncement(`Wicket: ${b.wicket.playerOutName} out ${b.wicket.type}. Score ${b.scoreAfter?.runs}/${b.scoreAfter?.wickets}.`);
        } else if (b.runs?.bat === 6) {
          setAnnouncement(`Six by ${b.striker?.name}. Score ${b.scoreAfter?.runs}/${b.scoreAfter?.wickets}.`);
        } else if (b.runs?.bat === 4) {
          setAnnouncement(`Four by ${b.striker?.name}. Score ${b.scoreAfter?.runs}/${b.scoreAfter?.wickets}.`);
        } else if (b.isLegal && b.scoreAfter?.legalBalls % 6 === 0) {
          setAnnouncement(`End of over ${b.over}. Score ${b.scoreAfter?.runs}/${b.scoreAfter?.wickets}.`);
        }
        return;
      }

      if (msg.type === 'commentary') {
        setBallsMap((prev) => {
          const existing = prev.get(msg.seq);
          if (!existing) {
            pendingCommentaryRef.current.set(msg.seq, { text: msg.text, source: msg.source });
            return prev;
          }
          const next = new Map(prev);
          next.set(msg.seq, {
            ...existing,
            commentary: { status: 'ready', text: msg.text, source: msg.source }
          });
          return next;
        });
        return;
      }

      if (msg.type === 'window') {
        if (msg.status === 'open') {
          setPredictionWindow({
            cycle: msg.cycle,
            innings: msg.innings,
            over: msg.over,
            status: 'open'
          });
          setNewWindowPulse(true);
        } else {
          setPredictionWindow((prev) => {
            if (prev && prev.cycle === msg.cycle && prev.innings === msg.innings && prev.over === msg.over) {
              return { ...prev, status: msg.status };
            }
            return prev;
          });
        }
        return;
      }

      if (msg.type === 'leaderboard' && Array.isArray(msg.top)) {
        setLeaderboard(msg.top);
        return;
      }

      if (msg.type === 'chat' && msg.message) {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === msg.message.id)) return prev;
          return [...prev.slice(-99), msg.message];
        });
        return;
      }

      if (msg.type === 'innings_summary') {
        setSummaries((prev) => {
          const filtered = prev.filter((s) => !(s.cycle === msg.cycle && s.innings === msg.innings));
          return [
            {
              cycle: msg.cycle,
              innings: msg.innings,
              highlights: msg.highlights,
              source: msg.source
            },
            ...filtered
          ].slice(0, 2);
        });
        return;
      }

      if (msg.type === 'prediction_result') {
        setLastResult(msg);
        if (msg.void) {
          addToast(`Over ${msg.over} void: innings ended early.`, 'info');
        } else {
          const label = msg.exact ? 'Exact' : msg.points === 3 ? 'Near' : 'Miss';
          addToast(
            `Over ${msg.over} scored ${msg.runs}. ${label}, +${msg.points} points.`,
            msg.exact ? 'success' : 'info'
          );
        }
        if (isAuthenticated) {
          getMyPredictionsApi(matchId)
            .then((d) => setMyPredictions(d.predictions || []))
            .catch(() => {});
        }
        return;
      }

      if (msg.type === 'achievement_unlocked') {
        addToast(`Badge unlocked: ${msg.title}`, 'badge');
      }
    },
    [addToast, isAuthenticated, matchId]
  );

  const handleReplayEnd = useCallback(async () => {
    await loadAuxiliary();
    // Repair any pending commentary lines missed during disconnect
    setBallsMap((prev) => {
      let oldestPending = null;
      for (const b of prev.values()) {
        if (b.commentary?.status === 'pending') {
          if (oldestPending === null || b.seq < oldestPending) oldestPending = b.seq;
        }
      }
      if (oldestPending !== null) {
        getBallsSinceApi(matchId, Math.max(0, oldestPending - 1), 100)
          .then((d) => {
            if (d?.balls?.length) {
              setBallsMap((cur) => mergeBalls(cur, d.balls));
            }
          })
          .catch(() => {});
      }
      return prev;
    });
  }, [loadAuxiliary, matchId]);

  const socket = useMatchSocket({
    matchId,
    enabled: !loading && !error && Boolean(match),
    isAuthenticated,
    initialSeq,
    onEvent: handleWsEvent,
    onReplayEnd: handleReplayEnd
  });

  const loadOlderBalls = useCallback(async () => {
    const seqs = [...ballsMap.keys()].sort((a, b) => a - b);
    if (seqs.length === 0 || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const data = await getBallsBeforeApi(matchId, seqs[0], 30);
      setBallsMap((prev) => mergeBalls(prev, data.balls || []));
      setHasOlder(Boolean(data.hasMore));
    } catch {
      // ignore
    } finally {
      setLoadingOlder(false);
    }
  }, [ballsMap, loadingOlder, matchId]);

  const refreshMyPredictions = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await getMyPredictionsApi(matchId);
      setMyPredictions(data.predictions || []);
    } catch {
      // ignore
    }
  }, [isAuthenticated, matchId]);

  const ballsDesc = useMemo(
    () => [...ballsMap.values()].sort((a, b) => b.seq - a.seq),
    [ballsMap]
  );

  return {
    match,
    scoreboard,
    ballsDesc,
    predictionWindow,
    myPredictions,
    lastResult,
    leaderboard,
    leaderboardMe,
    chatMessages,
    summaries,
    hasOlder,
    loadingOlder,
    loading,
    error,
    announcement,
    newWindowPulse,
    clearWindowPulse: () => setNewWindowPulse(false),
    connState: socket.connState,
    retryInSec: socket.retryInSec,
    lastUpdatedAt: socket.lastUpdatedAt,
    retryNow: socket.retryNow,
    reload: loadInitial,
    loadOlderBalls,
    refreshMyPredictions
  };
}
