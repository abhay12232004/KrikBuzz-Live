import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';

export function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto mt-10">
      <Card title="Page not found">
        <p className="text-sm text-text-2">The page you asked for does not exist.</p>
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[8px] bg-crimson hover:bg-crimson-hover text-text text-sm font-semibold"
        >
          Back to home
        </Link>
      </Card>
    </div>
  );
}
