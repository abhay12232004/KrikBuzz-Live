import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { CHAT_MAX_LENGTH } from '../../utils/constants.js';
import { formatTime } from '../../utils/format.js';
import { postChatApi } from '../../services/matchService.js';
import { extractErrorMessage } from '../../services/api.js';

export function FanChat({ matchId, isAuthenticated, messages = [] }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showNewBtn, setShowNewBtn] = useState(false);
  const logRef = useRef(null);
  const atBottomRef = useRef(true);

  const scrollToBottom = () => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setShowNewBtn(false);
    atBottomRef.current = true;
  };

  useEffect(() => {
    if (atBottomRef.current) {
      scrollToBottom();
    } else if (messages.length > 0) {
      setShowNewBtn(true);
    }
  }, [messages.length]);

  const handleScroll = () => {
    const el = logRef.current;
    if (!el) return;
    const isBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    atBottomRef.current = isBottom;
    if (isBottom) setShowNewBtn(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      await postChatApi(matchId, trimmed);
      setText('');
      atBottomRef.current = true;
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not send message.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card title="Fan chat" className="h-[420px]">
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={logRef}
          role="log"
          aria-live="polite"
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2.5"
        >
          {messages.length === 0 ? (
            <EmptyState title="No messages yet." />
          ) : (
            messages.map((m) => (
              <div key={m.id} className="flex items-start gap-2.5 text-sm">
                <div
                  className="w-7 h-7 rounded-[4px] bg-surface-2 border border-border flex items-center justify-center text-xs font-bold text-yellow uppercase shrink-0"
                  aria-hidden="true"
                >
                  {(m.name || 'F')[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-text truncate">{m.name}</span>
                    <span className="text-[11px] text-text-3 tabular-nums shrink-0">
                      {formatTime(m.createdAt)}
                    </span>
                  </div>
                  <p className="text-text-2 break-words">{m.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {showNewBtn && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-[8px] bg-blue text-text text-xs font-semibold shadow-[0_8px_24px_rgba(0,0,0,0.4)] cursor-pointer"
          >
            New messages
          </button>
        )}
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 pt-2 border-t border-border">
          <div className="flex items-center justify-between text-xs text-text-3">
            <label htmlFor="chat-input">Message</label>
            <span className="tabular-nums">
              {text.length}/{CHAT_MAX_LENGTH}
            </span>
          </div>
          <div className="flex gap-2">
            <input
              id="chat-input"
              type="text"
              maxLength={CHAT_MAX_LENGTH}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message"
              className="flex-1 min-w-0 h-[44px] px-3 rounded-[8px] bg-surface-2 border border-border-strong text-text text-[16px] placeholder:text-text-3"
            />
            <Button type="submit" disabled={sending || !text.trim()}>
              Send
            </Button>
          </div>
          {error && (
            <p className="flex items-center gap-1.5 text-xs text-error-text" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
        </form>
      ) : (
        <div className="pt-2 border-t border-border">
          <Link
            to="/login"
            className="min-h-[44px] px-4 rounded-[8px] border border-border-strong text-text text-sm font-semibold flex items-center justify-center hover:bg-surface-2"
          >
            Log in to join the chat
          </Link>
        </div>
      )}
    </Card>
  );
}
