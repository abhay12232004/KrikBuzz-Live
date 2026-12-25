import { Navbar } from './Navbar.jsx';
import { BottomNav } from './BottomNav.jsx';
import { Footer } from './Footer.jsx';

function StadiumBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Luminous white corner illumination fading smoothly into Deep Aubergine atmosphere */}
      <div className="bg-corner-tl absolute -top-24 -left-24 w-[66vw] h-[54vw] max-w-[840px] max-h-[680px]" />
      <div className="bg-corner-tr absolute -top-24 -right-24 w-[66vw] h-[54vw] max-w-[840px] max-h-[680px]" />
      <div className="bg-corner-br absolute -bottom-24 -right-24 w-[64vw] h-[52vw] max-w-[820px] max-h-[660px]" />
      <div className="bg-corner-bl absolute -bottom-24 -left-24 w-[54vw] h-[46vw] max-w-[680px] max-h-[560px]" />

      {/* Crisp white vector stadium floodlight rays */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-55"
      >
        <defs>
          <linearGradient id="beamL" x1="0%" y1="0%" x2="75%" y2="85%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
            <stop offset="38%" stopColor="#DDE3E8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#3A0F34" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamR" x1="100%" y1="0%" x2="25%" y2="85%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="38%" stopColor="#DDE3E8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#3A0F34" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbon" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3A0F34" stopOpacity="0" />
            <stop offset="60%" stopColor="#3A0F34" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#EAAA00" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        <polygon points="0,0 140,0 600,520 0,340" fill="url(#beamL)" />
        <polygon points="1440,0 1300,0 840,520 1440,340" fill="url(#beamR)" />

        <path d="M -80 340 Q 720 190 1520 340" fill="none" stroke="#DDE3E8" strokeWidth="1" opacity="0.09" />
        <path d="M -80 390 Q 720 240 1520 390" fill="none" stroke="#EAAA00" strokeWidth="1" opacity="0.06" />

        <path d="M 840 900 Q 1120 800 1440 640 L 1440 900 Z" fill="url(#ribbon)" />
        <path d="M 980 900 Q 1210 830 1440 700" fill="none" stroke="#DDE3E8" strokeWidth="1" opacity="0.14" />
        <path d="M 1080 900 Q 1280 855 1440 755" fill="none" stroke="#EAAA00" strokeWidth="1" opacity="0.18" />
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
