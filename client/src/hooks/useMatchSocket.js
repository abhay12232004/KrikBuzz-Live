import { useCallback, useEffect, useRef, useState } from 'react';
import { WS_URL } from '../utils/constants.js';
import { issueWsTicketApi } from '../services/authService.js';

const BACKOFF_MS = [500, 1000, 2000, 4000, 8000, 10000];

export function useMatchSocket({
  matchId,
  enabled,
  isAuthenticated,
  initialSeq = 0,
  onEvent,
  onReplayEnd
}) {
  const [connState, setConnState] = useState('connecting');
  const [retryInSec, setRetryInSec] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const lastSeqRef = useRef(initialSeq);
  const attemptRef = useRef(0);
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const deadTimerRef = useRef(null);
  const pingTimerRef = useRef(null);
  const onEventRef = useRef(onEvent);
  const onReplayEndRef = useRef(onReplayEnd);
  const isAuthRef = useRef(isAuthenticated);
  const unmountedRef = useRef(false);

  onEventRef.current = onEvent;
  onReplayEndRef.current = onReplayEnd;
  isAuthRef.current = isAuthenticated;

  useEffect(() => {
    if (initialSeq > lastSeqRef.current) {
      lastSeqRef.current = initialSeq;
    }
  }, [initialSeq]);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    if (deadTimerRef.current) clearTimeout(deadTimerRef.current);
    if (pingTimerRef.current) clearInterval(pingTimerRef.current);
    reconnectTimerRef.current = null;
    countdownTimerRef.current = null;
    deadTimerRef.current = null;
    pingTimerRef.current = null;
  }, []);

  const connect = useCallback(() => {
    if (!enabled || !matchId || unmountedRef.current) return;
    if (!navigator.onLine) {
      setConnState('offline');
      return;
    }

    clearTimers();
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    setConnState(attemptRef.current === 0 ? 'connecting' : 'reconnecting');
    const url = `${WS_URL}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    const resetDeadTimer = () => {
      if (deadTimerRef.current) clearTimeout(deadTimerRef.current);
      deadTimerRef.current = setTimeout(() => {
        if (wsRef.current === ws) {
          ws.close();
        }
      }, 25_000);
    };

    ws.onopen = async () => {
      if (unmountedRef.current) return;
      resetDeadTimer();
      setConnState('replaying');

      pingTimerRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 25_000);

      if (isAuthRef.current) {
        try {
          const { ticket } = await issueWsTicketApi();
          if (ws.readyState === WebSocket.OPEN && ticket) {
            ws.send(JSON.stringify({ type: 'auth', ticket }));
          }
        } catch {
          // Personal events simply wait for next reconnect
        }
      }
    };

    ws.onmessage = (evt) => {
      resetDeadTimer();
      setLastUpdatedAt(new Date().toISOString());
      let msg;
      try {
        msg = JSON.parse(evt.data);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'ball' && typeof msg.seq === 'number') {
        if (msg.seq <= lastSeqRef.current) return; // duplicate
        if (msg.seq > lastSeqRef.current + 1) {
          // Never skip a gap: reconnect from last contiguous seq
          ws.close();
          return;
        }
        lastSeqRef.current = msg.seq;
      }

      if (msg.type === 'replay_end') {
        attemptRef.current = 0;
        setRetryInSec(0);
        setConnState('live');
        if (onReplayEndRef.current) onReplayEndRef.current(msg);
        return;
      }

      if (onEventRef.current) {
        onEventRef.current(msg);
      }
    };

    ws.onclose = () => {
      clearTimers();
      if (unmountedRef.current) return;
      if (!navigator.onLine) {
        setConnState('offline');
        return;
      }
      const idx = Math.min(attemptRef.current, BACKOFF_MS.length - 1);
      const base = BACKOFF_MS[idx];
      const jitter = Math.floor(Math.random() * base * 0.3);
      const delay = base + jitter;
      attemptRef.current += 1;

      setConnState('reconnecting');
      setRetryInSec(Math.max(1, Math.ceil(delay / 1000)));
      countdownTimerRef.current = setInterval(() => {
        setRetryInSec((s) => (s > 1 ? s - 1 : 0));
      }, 1000);
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  }, [enabled, matchId, clearTimers]);

  const retryNow = useCallback(() => {
    attemptRef.current = 0;
    connect();
  }, [connect]);

  useEffect(() => {
    unmountedRef.current = false;
    if (enabled && matchId) {
      connect();
    }

    const onOnline = () => {
      attemptRef.current = 0;
      connect();
    };
    const onOffline = () => {
      clearTimers();
      setConnState('offline');
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && wsRef.current?.readyState !== WebSocket.OPEN) {
        attemptRef.current = 0;
        connect();
      }
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      unmountedRef.current = true;
      clearTimers();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibility);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [enabled, matchId, connect, clearTimers]);

  const updateKnownSeq = useCallback((seq) => {
    if (typeof seq === 'number' && seq > lastSeqRef.current) {
      lastSeqRef.current = seq;
    }
  }, []);

  return { connState, retryInSec, lastUpdatedAt, retryNow, updateKnownSeq };
}
