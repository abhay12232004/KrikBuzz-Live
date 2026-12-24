import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { ASK_MAX_LENGTH, ASK_SUGGESTIONS } from '../../utils/constants.js';
import { askMatchApi } from '../../services/matchService.js';
import { extractErrorMessage } from '../../services/api.js';

export function AskTheMatch({ matchId }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);

  const ask = async (qText) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError('');
    try {
      const data = await askMatchApi(matchId, trimmed);
      setHistory((prev) => [{ q: trimmed, a: data.answer }, ...prev].slice(0, 5));
      setQuestion('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not answer right now.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    ask(question);
  };

  return (
    <Card
      title="Ask the Match"
      action={<span className="text-xs text-text-3">From stored match data</span>}
    >
      <div className="flex flex-wrap gap-2">
        {ASK_SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={loading}
            onClick={() => ask(s)}
            className="min-h-[36px] px-3 rounded-[8px] bg-surface-2 border border-border-strong text-xs font-medium text-text-2 hover:text-text hover:border-yellow cursor-pointer disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="ask-input" className="sr-only">
          Ask a question about this match
        </label>
        <input
          id="ask-input"
          type="text"
          maxLength={ASK_MAX_LENGTH}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, run rate, wickets..."
          className="flex-1 min-w-0 h-[44px] px-3 rounded-[8px] bg-surface-2 border border-border-strong text-text text-[16px] placeholder:text-text-3"
        />
        <Button type="submit" disabled={loading || !question.trim()}>
          {loading ? 'Thinking...' : 'Ask'}
        </Button>
      </form>

      {error && (
        <div className="flex items-center justify-between gap-2 text-sm text-error-text" role="alert">
          <span className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button variant="text" onClick={() => ask(question)} className="text-xs">
            Retry
          </Button>
        </div>
      )}

      {history.length > 0 && (
        <div className="flex flex-col gap-2.5 pt-2 border-t border-border">
          {history.map((item, idx) => (
            <div key={idx} className="rounded-[8px] bg-surface-2 p-3 text-sm flex flex-col gap-1">
              <p className="font-semibold text-text-2">{item.q}</p>
              <p className="text-text">{item.a}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
