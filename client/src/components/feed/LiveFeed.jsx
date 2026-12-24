import { motion } from 'framer-motion';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';
import { Tag } from '../ui/Tag.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { describeBallFact, formatTime, getBallChipInfo } from '../../utils/format.js';
import { MAX_FEED_ROWS } from '../../utils/constants.js';

export function LiveFeed({ ballsDesc = [], hasOlder, loadingOlder, onLoadOlder }) {
  const visible = ballsDesc.slice(0, MAX_FEED_ROWS);

  return (
    <Card title="Ball-by-ball feed">
      {visible.length === 0 ? (
        <EmptyState title="Waiting for the first ball." />
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {visible.map((ball, idx) => {
            const chip = getBallChipInfo(ball);
            const isNewest = idx === 0;
            const isOverEnd = ball.isLegal && ball.scoreAfter?.legalBalls % 6 === 0;
            const commentaryReady = ball.commentary?.status === 'ready' && ball.commentary?.text;
            const isAi = ball.commentary?.source === 'ai' || ball.commentary?.source === 'cache';

            return (
              <div key={ball.seq}>
                {isOverEnd && (
                  <div className="py-2 px-3 my-1 rounded-[8px] bg-surface-2 text-sm font-medium text-yellow tabular-nums">
                    End of over {ball.over}: {ball.scoreAfter?.runs}/{ball.scoreAfter?.wickets}
                  </div>
                )}
                <motion.article
                  initial={isNewest ? { opacity: 0, y: -8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={`py-3 flex items-start gap-3 ${
                    isNewest ? 'border-l-[3px] border-l-crimson pl-3 -ml-1' : ''
                  }`}
                >
                  <div className="flex flex-col items-center gap-1 shrink-0 w-10">
                    <span className="text-xs font-medium text-text-3 tabular-nums">
                      {ball.label}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-bold leading-none tabular-nums ${
                        chip.label.length > 2 ? 'text-[11px]' : 'text-[16px]'
                      } ${chip.cls}`}
                    >
                      {chip.label}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[15px] font-medium text-text">
                        {describeBallFact(ball)}
                      </p>
                      <span className="text-xs text-text-3 tabular-nums shrink-0">
                        {formatTime(ball.createdAt)}
                      </span>
                    </div>

                    {commentaryReady ? (
                      <div className="flex items-start gap-2 text-sm text-text-2">
                        <span className="flex-1">{ball.commentary.text}</span>
                        <Tag variant={isAi ? 'ai' : 'auto'} className="shrink-0 mt-0.5">
                          {isAi ? 'AI' : 'Auto'}
                        </Tag>
                      </div>
                    ) : (
                      <p className="text-sm text-text-3">Writing commentary</p>
                    )}
                  </div>
                </motion.article>
              </div>
            );
          })}
        </div>
      )}

      {hasOlder && (
        <div className="pt-2">
          <Button
            variant="secondary"
            onClick={onLoadOlder}
            disabled={loadingOlder}
            className="w-full"
          >
            {loadingOlder ? 'Loading older balls...' : 'Show older balls'}
          </Button>
        </div>
      )}
    </Card>
  );
}
