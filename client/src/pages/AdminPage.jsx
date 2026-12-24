import { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Tag } from '../components/ui/Tag.jsx';
import { Dialog } from '../components/ui/Dialog.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { getAdminStatusApi, simulateApi } from '../services/matchService.js';
import { DEMO_MATCH_ID } from '../utils/constants.js';
import { extractErrorMessage } from '../services/api.js';

export function AdminPage() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const loadStatus = async () => {
    try {
      const data = await getAdminStatusApi(DEMO_MATCH_ID);
      setStatus(data);
      setError('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load admin status.'));
    }
  };

  useEffect(() => {
    loadStatus();
    const t = setInterval(loadStatus, 4000);
    return () => clearInterval(t);
  }, []);

  const act = async (action) => {
    setBusy(true);
    setError('');
    try {
      await simulateApi(DEMO_MATCH_ID, action);
      await loadStatus();
    } catch (err) {
      setError(extractErrorMessage(err, 'Action failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[28px] lg:text-[36px] font-bold text-text">
          Admin dashboard
        </h1>
        <Tag variant="simulated">Match: {DEMO_MATCH_ID}</Tag>
      </div>

      {error && <ErrorState message={error} onRetry={loadStatus} />}

      <Card title="Simulator controls">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => act('start')} disabled={busy}>
            Start
          </Button>
          <Button variant="secondary" onClick={() => act('stop')} disabled={busy}>
            Stop
          </Button>
          <Button variant="secondary" onClick={() => act('ball')} disabled={busy}>
            Bowl one ball
          </Button>
          <Button variant="secondary" onClick={() => setConfirmReset(true)} disabled={busy}>
            New cycle
          </Button>
        </div>
      </Card>

      {status && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card>
            <span className="text-xs text-text-3 uppercase">Status</span>
            <span className="font-display text-[22px] font-bold text-text capitalize">
              {status.status}
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">Cycle / Innings</span>
            <span className="font-display text-[22px] font-bold text-text tabular-nums">
              {status.cycle} / {status.innings}
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">Score</span>
            <span className="font-display text-[22px] font-bold text-yellow tabular-nums">
              {status.score} ({status.overs})
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">Last seq</span>
            <span className="font-display text-[22px] font-bold text-text tabular-nums">
              {status.lastSeq}
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">Sockets (this instance)</span>
            <span className="font-display text-[22px] font-bold text-text tabular-nums">
              {status.sockets}
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">Commentary queue</span>
            <span className="font-display text-[22px] font-bold text-text tabular-nums">
              {status.queueLength}
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">AI calls today</span>
            <span className="font-display text-[22px] font-bold text-text tabular-nums">
              {status.aiCallsToday}
            </span>
          </Card>
          <Card>
            <span className="text-xs text-text-3 uppercase">Redis</span>
            <span className="font-display text-[22px] font-bold text-text uppercase">
              {status.redis}
            </span>
          </Card>
        </div>
      )}

      <Dialog
        open={confirmReset}
        title="Start a new cycle?"
        description="Pending predictions will be void."
        confirmLabel="New cycle"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          act('reset');
        }}
      />
    </div>
  );
}
