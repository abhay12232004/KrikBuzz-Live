import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Logo } from '../components/layout/Logo.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { extractErrorMessage } from '../services/api.js';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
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
      await signup({ name, email, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create account.'));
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
          <li>Unlock five lifetime badges for exact predictions.</li>
        </ul>
      </div>

      <div className="p-6 md:p-8 flex flex-col gap-5">
        <h1 className="font-display text-[28px] font-bold text-text">Create account</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Name"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={40}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />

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
              label="Password (min 8 characters)"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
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
            {loading ? 'Creating account...' : 'Sign up'}
          </Button>
        </form>

        <p className="text-xs text-text-3">
          By creating an account you accept the{' '}
          <Link to="/terms" className="text-blue-text hover:underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="text-blue-text hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

        <p className="text-sm text-text-2">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-text font-semibold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
