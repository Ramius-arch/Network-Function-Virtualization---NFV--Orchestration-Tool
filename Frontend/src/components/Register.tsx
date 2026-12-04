import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Network, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildApiUrl } from '../utils/api';

interface RegisterProps {
  onRegisterSuccess: () => void;
  onNavigateLogin?: () => void;
  onNavigateHome?: () => void;
}

const Register: React.FC<RegisterProps> = ({ onRegisterSuccess, onNavigateLogin, onNavigateHome }) => {
  const { loginAsGuest } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    const trimmedUser = username.trim();
    if (trimmedUser.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(buildApiUrl('/api/auth/register'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

      const data = (await response.json().catch(() => ({}))) as { message?: string };

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          onRegisterSuccess();
        }, 900);
        return;
      }

      if (response.status >= 500 || response.status === 404) {
        setError('Backend authentication gateway is offline. Use Launch Sandbox to evaluate locally.');
      } else {
        setError(data.message || 'Registration failed.');
      }
    } catch {
      setError('Cannot reach the authentication server. Use Launch Sandbox to evaluate locally.');
    } finally {
      setLoading(false);
    }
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
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] pt-1">
              Create operator account
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Register credentials on your live orchestration backend.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="register-username" className="block text-sm font-medium text-[var(--text-secondary)]">
                Username
              </label>
              <input
                type="text"
                id="register-username"
                name="username"
                autoComplete="username"
                className="ops-input w-full"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                placeholder="netops-admin"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-password" className="block text-sm font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="register-password"
                  name="password"
                  autoComplete="new-password"
                  className="ops-input w-full pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  placeholder="Minimum 8 characters"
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

            <div className="space-y-1.5">
              <label htmlFor="register-confirm" className="block text-sm font-medium text-[var(--text-secondary)]">
                Confirm password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                id="register-confirm"
                name="confirmPassword"
                autoComplete="new-password"
                className="ops-input w-full"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                placeholder="Re-enter password"
                required
              />
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm text-[var(--status-danger)] bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 px-3.5 py-2.5 rounded-md"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="text-sm text-[var(--status-ok)] bg-[var(--status-ok)]/10 border border-[var(--status-ok)]/30 px-3.5 py-2.5 rounded-md"
              >
                Account created. Redirecting to sign in...
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <button
            type="button"
            onClick={loginAsGuest}
            disabled={loading}
            className="btn-press w-full py-2.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" strokeWidth={1.75} />
            <span>Launch Sandbox (Guest)</span>
          </button>

          {onNavigateLogin && (
            <p className="text-center text-sm text-[var(--text-secondary)] pt-1">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onNavigateLogin}
                className="text-[var(--brand-accent)] hover:underline font-medium cursor-pointer"
              >
                Sign in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;
