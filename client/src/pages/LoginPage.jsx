import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Logo } from '../components/layout/Logo.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { extractErrorMessage } from '../services/api.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 bg-surface surface-elevated border border-border rounded-[12px] overflow-hidden mt-4">
      <div className="hidden md:flex flex-col justify-between p-8 bg-bg editorial-grid border-r border-border">
        <Logo />
        <ul className="flex flex-col gap-3 text-sm text-text-2">
          <li>Real-time simulated cricket score under one second.</li>
          <li>Predict every upcoming over for 10, 3 or 0 points.</li>
          <li>Moderated live fan chat and match answers from stored data.</li>
        </ul>
      </div>

      <div className="p-6 md:p-8 flex flex-col gap-5">
        <h1 className="font-display text-[28px] font-bold text-text">Log in</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-[34px] min-h-[32px] min-w-[32px] flex items-center justify-center text-text-3 hover:text-text cursor-pointer"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {error && (
            <p className="flex items-center gap-1.5 text-sm text-error-text" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          <Button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Log in'}
          </Button>
        </form>

        <p className="text-sm text-text-2">
          New here?{' '}
          <Link to="/signup" className="text-blue-text font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
