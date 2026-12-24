import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, AlertCircle } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { BUCKETS } from '../../utils/constants.js';
import { submitPredictionApi } from '../../services/matchService.js';
import { extractErrorMessage } from '../../services/api.js';

export function PredictionPanel({
  matchId,
  isAuthenticated,
  predictionWindow,
  myPredictions = [],
  lastResult,
  onSubmitted
}) {
  const [selected, setSelected] = useState('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [predictionWindow?.cycle, predictionWindow?.innings, predictionWindow?.over]);

  const existingForWindow = predictionWindow
    ? myPredictions.find(
        (p) =>
          p.cycle === predictionWindow.cycle &&
          p.innings === predictionWindow.innings &&
          p.over === predictionWindow.over
      )
    : null;

  const pendingPrev = myPredictions.find(
    (p) =>
      p.status === 'pending' &&
      (!predictionWindow ||
        p.cycle !== predictionWindow.cycle ||
        p.innings !== predictionWindow.innings ||
        p.over !== predictionWindow.over)
  );

  const isOpen = predictionWindow?.status === 'open';
  const title = predictionWindow
    ? `Predict over ${predictionWindow.over}`
    : 'Over predictions';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !predictionWindow || !isOpen || existingForWindow) return;
    setSubmitting(true);
    setError('');
    try {
      await submitPredictionApi(matchId, {
        innings: predictionWindow.innings,
        over: predictionWindow.over,
        bucket: selected
      });
      if (onSubmitted) await onSubmitted();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit prediction.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      title={title}
      action={
        predictionWindow && (
          <span className="text-xs font-medium text-text-3 tabular-nums">
            Innings {predictionWindow.innings}
          </span>
        )
      }
    >
      <p className="text-sm text-text-2">How many runs will this over produce?</p>

      {existingForWindow ? (
        <div className="p-3 rounded-[8px] bg-surface-2 border border-border text-sm text-text">
          Your pick: <span className="font-semibold text-yellow">{existingForWindow.bucket}</span>.
          Result after the over.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <fieldset disabled={!isAuthenticated || !isOpen || submitting} className="flex flex-col gap-2">
            <legend className="sr-only">Runs in upcoming over</legend>
            <div className="grid grid-cols-3 gap-2">
              {BUCKETS.map((bucket) => {
                const active = selected === bucket;
                return (
                  <label
                    key={bucket}
                    className={`min-h-[52px] rounded-[8px] border flex items-center justify-center gap-1.5 text-[15px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-yellow text-bg border-yellow'
                        : 'bg-surface-2 text-text border-border-strong hover:border-yellow'
                    } ${!isAuthenticated || !isOpen ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="radio"
                      name="bucket"
                      value={bucket}
                      checked={active}
                      onChange={() => setSelected(bucket)}
                      className="sr-only"
                    />
                    {active && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    <span className="tabular-nums">{bucket}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error && (
            <p className="flex items-center gap-1.5 text-sm text-error-text" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {isAuthenticated ? (
            <Button type="submit" disabled={!isOpen || submitting}>
              {submitting
                ? 'Locking in...'
                : isOpen
                  ? `Lock in ${selected}`
                  : 'Window locked'}
            </Button>
          ) : (
            <Link
              to="/login"
              className="min-h-[44px] px-4 rounded-[8px] bg-crimson hover:bg-crimson-hover text-text text-[15px] font-semibold flex items-center justify-center"
            >
              Log in to predict
            </Link>
          )}
        </form>
      )}

      <p className="text-xs text-text-3">
        Closes when the over starts. Exact 10 points, near 3.
      </p>

      {pendingPrev && (
        <div className="pt-2 border-t border-border text-xs text-text-2 tabular-nums">
          Now playing: over {pendingPrev.over}, your pick: {pendingPrev.bucket}
        </div>
      )}

      {lastResult && (
        <div className="pt-2 border-t border-border text-xs text-success tabular-nums">
          {lastResult.void
            ? `Over ${lastResult.over} void: innings ended early.`
            : `Over ${lastResult.over} scored ${lastResult.runs}. ${
                lastResult.exact ? 'Exact' : lastResult.points === 3 ? 'Near' : 'Miss'
              }, +${lastResult.points} points.`}
        </div>
      )}
    </Card>
  );
}
