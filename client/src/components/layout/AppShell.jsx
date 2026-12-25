import { Navbar } from './Navbar.jsx';
import { BottomNav } from './BottomNav.jsx';
import { Footer } from './Footer.jsx';

function StadiumBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Animated white/ice-silver corner floodlights blending into Deep Aubergine */}
      <div className="bg-corner-tl absolute -top-24 -left-24 w-[62vw] h-[54vw] max-w-[820px] max-h-[680px]" />
      <div className="bg-corner-tr absolute -top-24 -right-24 w-[62vw] h-[54vw] max-w-[820px] max-h-[680px]" />
      <div className="bg-corner-br absolute -bottom-24 -right-24 w-[65vw] h-[54vw] max-w-[860px] max-h-[680px]" />

      {/* Vector stadium light beams, subtle tier arcs, and flowing light ribbons */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-55"
      >
        <defs>
          <linearGradient id="beamL" x1="0%" y1="0%" x2="80%" y2="90%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="35%" stopColor="#DDE3E8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#3A0F34" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamR" x1="100%" y1="0%" x2="20%" y2="90%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
            <stop offset="35%" stopColor="#DDE3E8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#3A0F34" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbon" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3A0F34" stopOpacity="0" />
            <stop offset="55%" stopColor="#8B337A" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#EAAA00" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Left & right stadium floodlight cones */}
        <polygon points="0,0 160,0 640,560 0,380" fill="url(#beamL)" />
        <polygon points="1440,0 1280,0 800,560 1440,380" fill="url(#beamR)" />

        {/* Subtle stadium bowl arcs */}
        <path d="M -80 340 Q 720 190 1520 340" fill="none" stroke="#DDE3E8" strokeWidth="1" opacity="0.10" />
        <path d="M -80 385 Q 720 235 1520 385" fill="none" stroke="#DDE3E8" strokeWidth="1" opacity="0.07" />
        <path d="M -80 430 Q 720 280 1520 430" fill="none" stroke="#EAAA00" strokeWidth="1" opacity="0.08" />

        {/* Bottom-right flowing ribbons */}
        <path d="M 780 900 Q 1080 790 1440 610 L 1440 900 Z" fill="url(#ribbon)" />
        <path d="M 920 900 Q 1180 820 1440 680" fill="none" stroke="#DDE3E8" strokeWidth="1.2" opacity="0.16" />
        <path d="M 1040 900 Q 1260 845 1440 740" fill="none" stroke="#EAAA00" strokeWidth="1.2" opacity="0.22" />
      </svg>
    </div>
  );
}

export function AppShell({ children }) {
  return (
    <div className="relative min-h-screen flex flex-col bg-bg text-text">
      <StadiumBackdrop />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-yellow focus:text-bg focus:px-3 focus:py-2 focus:rounded-[8px] focus:font-semibold"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="relative z-10 flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-6 lg:px-8 py-6 lg:py-8">
        {children}
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
      <BottomNav />
    </div>
  );
}
