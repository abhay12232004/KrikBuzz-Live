import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-border mt-8 pb-20 md:pb-6">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-sm text-text-3">
        <span>Krikbuzz Live (Simulated match demo)</span>
        <div className="flex items-center gap-4">
          <Link to="/privacy" className="hover:text-text underline-offset-2 hover:underline">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-text underline-offset-2 hover:underline">
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
