import { motion } from 'framer-motion';
import { getBallChipInfo } from '../../utils/format.js';

export function RecentBalls({ ballsDesc = [] }) {
  const recent = ballsDesc.slice(0, 12).reverse();

  return (
    <section
      aria-label="Recent deliveries"
      className="bg-surface/85 backdrop-blur-md surface-elevated border border-border rounded-[12px] px-4 py-3.5 flex items-center gap-3.5 overflow-x-auto"
    >
      <span className="text-[11px] font-semibold text-text-3 uppercase tracking-[0.08em] shrink-0">
        Last 12
      </span>
      {recent.length === 0 ? (
        <span className="text-sm text-text-3">Waiting for the first ball.</span>
      ) : (
        <div className="flex items-center gap-2.5 shrink-0">
          {recent.map((ball, idx) => {
            const chip = getBallChipInfo(ball);
            const isNewest = idx === recent.length - 1;
            return (
              <motion.div
                key={ball.seq}
                initial={chip.highlight ? { scale: 1 } : false}
                animate={chip.highlight ? { scale: [1, 1.15, 1] } : undefined}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                title={`Over ${ball.label}`}
                className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-bold leading-none tabular-nums shrink-0 ${
                  chip.label.length > 2 ? 'text-[11px]' : 'text-[16px]'
                } ${chip.cls} ${isNewest ? 'ring-2 ring-yellow ring-offset-2 ring-offset-surface' : ''}`}
              >
                {chip.label}
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}
