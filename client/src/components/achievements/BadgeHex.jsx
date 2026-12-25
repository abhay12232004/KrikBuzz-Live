import { Crown, Gem, Trophy, Star, Eye, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

const ICONS = {
  KING: Crown,
  MASTER: Gem,
  CHAMPION: Trophy,
  LEGEND: Star,
  ORACLE: Eye
};

export function BadgeHex({ code, unlocked = false }) {
  const Icon = unlocked ? ICONS[code] || Trophy : Lock;

  return (
    <motion.div
      initial={unlocked ? { scale: 0.8 } : false}
      animate={unlocked ? { scale: 1 } : undefined}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative w-[72px] h-[72px] shrink-0 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg viewBox="0 0 72 72" className="w-[72px] h-[72px] absolute inset-0">
        <polygon
          points="36,3 66,20 66,52 36,69 6,52 6,20"
          fill={unlocked ? '#FFB020' : '#2C1A3D'}
          stroke={unlocked ? '#FFB020' : '#442D58'}
          strokeWidth="2"
        />
      </svg>
      <Icon
        className={`w-7 h-7 relative z-10 ${unlocked ? 'text-bg' : 'text-text-3'}`}
        aria-hidden="true"
      />
    </motion.div>
  );
}
