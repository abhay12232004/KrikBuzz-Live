import { Navbar } from './Navbar.jsx';
import { BottomNav } from './BottomNav.jsx';
import { Footer } from './Footer.jsx';

export function AppShell({ children }) {
  return (
    <div className="relative min-h-screen flex flex-col bg-bg text-text">
      {/* Animated corner white-to-aubergine ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="bg-corner-tl absolute -top-24 -left-24 w-[65vw] h-[65vw] max-w-[780px] max-h-[780px]" />
        <div className="bg-corner-br absolute -bottom-24 -right-24 w-[65vw] h-[65vw] max-w-[780px] max-h-[780px]" />
        <div className="bg-corner-tr absolute -top-20 -right-20 w-[48vw] h-[48vw] max-w-[560px] max-h-[560px]" />
      </div>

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
