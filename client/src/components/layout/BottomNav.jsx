import { NavLink } from 'react-router-dom';
import { Home, Radio, Trophy, Award } from 'lucide-react';
import { DEMO_MATCH_ID } from '../../utils/constants.js';

export function BottomNav() {
  const cls = ({ isActive }) =>
    `flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 text-[12px] font-medium border-t-[2px] ${
      isActive ? 'text-yellow border-yellow' : 'text-text-2 border-transparent'
    }`;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border flex pb-[env(safe-area-inset-bottom)]"
    >
      <NavLink to="/" end className={cls}>
        <Home className="w-5 h-5" aria-hidden="true" />
        <span>Home</span>
      </NavLink>
      <NavLink to={`/match/${DEMO_MATCH_ID}`} className={cls}>
        <Radio className="w-5 h-5" aria-hidden="true" />
        <span>Match</span>
      </NavLink>
      <NavLink to="/leaderboard" className={cls}>
        <Trophy className="w-5 h-5" aria-hidden="true" />
        <span>Table</span>
      </NavLink>
      <NavLink to="/achievements" className={cls}>
        <Award className="w-5 h-5" aria-hidden="true" />
        <span>Badges</span>
      </NavLink>
    </nav>
  );
}
