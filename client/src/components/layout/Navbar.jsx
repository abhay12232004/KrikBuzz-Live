import { NavLink, Link } from 'react-router-dom';
import { User, LogOut } from 'lucide-react';
import { Logo } from './Logo.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { DEMO_MATCH_ID } from '../../utils/constants.js';

export function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();

  const linkCls = ({ isActive }) =>
    `min-h-[44px] inline-flex items-center px-2.5 text-[14px] tracking-[0.02em] font-semibold border-b-[3px] transition-colors duration-150 ${
      isActive ? 'text-text border-yellow' : 'text-text-2/80 border-transparent hover:text-text'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-surface/85 backdrop-blur-md border-b border-border surface-elevated">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Krikbuzz Live home" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          <NavLink to="/" end className={linkCls}>
            Home
          </NavLink>
          <NavLink to={`/match/${DEMO_MATCH_ID}`} className={linkCls}>
            Live match
          </NavLink>
          <NavLink to="/leaderboard" className={linkCls}>
            Leaderboard
          </NavLink>
          <NavLink to="/achievements" className={linkCls}>
            Achievements
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={linkCls}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="min-h-[44px] inline-flex items-center gap-2 px-3 rounded-[8px] text-sm font-medium text-text hover:bg-surface-2 transition-colors"
              >
                <User className="w-4 h-4 text-yellow" aria-hidden="true" />
                <span className="hidden sm:inline max-w-[120px] truncate">{user?.name}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-[8px] border border-border-strong text-sm font-semibold text-text-2 hover:text-text hover:bg-surface-2 transition-colors cursor-pointer"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="min-h-[44px] inline-flex items-center px-5 rounded-[8px] bg-yellow hover:bg-marigold-hover text-bg text-[14px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-150 active:scale-[0.98]"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
