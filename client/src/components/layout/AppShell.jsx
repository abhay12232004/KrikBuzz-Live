import { Navbar } from './Navbar.jsx';
import { BottomNav } from './BottomNav.jsx';
import { Footer } from './Footer.jsx';

export function AppShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-yellow focus:text-bg focus:px-3 focus:py-2 focus:rounded-[8px] focus:font-semibold"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-6 lg:px-8 py-6 lg:py-8">
        {children}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
