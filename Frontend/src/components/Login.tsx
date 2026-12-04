import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Network, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildApiUrl } from '../utils/api';

interface LoginProps {
  onLoginSuccess: (token: string) => void;
  onNavigateRegister?: () => void;
  onNavigateHome?: () => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess, onNavigateRegister, onNavigateHome }) => {
  const { loginAsGuest } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter both username and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(buildApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = (await response.json().catch(() => ({}))) as { token?: string; message?: string };

      if (response.ok && data.token) {
        onLoginSuccess(data.token);
        return;
      }

      if (response.status >= 500 || response.status === 404) {
        setError('Backend authentication gateway is offline. Use Instant Sandbox Access to explore locally.');
      } else {
        setError(data.message || 'Invalid credentials.');
      }
    } catch {
      setError('Cannot reach the authentication server. Use Instant Sandbox Access to explore locally.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    loginAsGuest();
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {onNavigateHome && (
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            <span>Back to overview</span>
          </button>
        )}

        <div className="ops-panel p-7 sm:p-8 text-left space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--brand-accent)]">
                <Network className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">Atomic NFV</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] pt-1">Operator sign in</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Authenticate against your control plane gateway, or launch the browser sandbox.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="username" className="block text-sm font-medium text-[var(--text-secondary)]">
                Username
              </label>
              <input
                type="text"
                id="username"
                name="username"
                autoComplete="username"
                className="ops-input w-full"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                placeholder="operator"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  className="ops-input w-full pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  placeholder="Enter password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm text-[var(--status-danger)] bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 px-3.5 py-2.5 rounded-md"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-subtle)]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[var(--bg-surface)] px-2.5 text-[var(--text-muted)]">or evaluate without setup</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={loading}
            className="btn-press w-full py-2.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" strokeWidth={1.75} />
            <span>Launch Sandbox (Guest)</span>
          </button>

          {onNavigateRegister && (
            <p className="text-center text-sm text-[var(--text-secondary)] pt-1">
              Need an operator account?{' '}
              <button
                type="button"
                onClick={onNavigateRegister}
                className="text-[var(--brand-accent)] hover:underline font-medium cursor-pointer"
              >
                Create account
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
