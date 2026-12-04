import React, { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, LayoutDashboard, LogOut, Menu, Network, Server, SlidersHorizontal, Terminal, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { useAccessibility, type FontSize, type ThemeMode } from '../context/AccessibilityContext';

const NAV_ITEMS = [
  { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Topology', path: '/topology', icon: Network },
  { label: 'Monitoring', path: '/monitoring', icon: Activity },
  { label: 'Provisioning', path: '/provisioning', icon: Server },
  { label: 'Operations', path: '/operations', icon: Terminal },
];

const Navbar: React.FC = () => {
  const { username, logout } = useAuth();
  const { envMode, setEnvMode } = useEnvironment();
  const { fontSize, setFontSize, highContrast, toggleHighContrast, theme, setTheme } = useAccessibility();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setDisplayOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setDisplayOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 h-[60px] bg-[var(--bg-canvas)]/95 backdrop-blur-sm border-b border-[var(--border-subtle)]">
      <div className="max-w-[1400px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand */}
        <NavLink to="/dashboard" className="flex items-center gap-2.5 shrink-0">
          <span className="w-7 h-7 rounded-md bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--brand-accent)]">
            <Network className="w-4 h-4" strokeWidth={1.75} />
          </span>
          <span className="font-semibold tracking-tight text-[15px] text-[var(--text-primary)]">Atomic</span>
        </NavLink>

        {/* Primary Desktop Nav */}
        <nav aria-label="Console navigation" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4" strokeWidth={1.75} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {/* Environment Mode Segmented Control */}
          <div
            role="group"
            aria-label="Runtime mode"
            className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          >
            <button
              type="button"
              onClick={() => setEnvMode('demo')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                envMode === 'demo'
                  ? 'bg-[var(--bg-elevated)] text-[var(--status-warn)] border border-[var(--status-warn)]/30'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] border border-transparent'
              }`}
            >
              Sandbox
            </button>
            <button
              type="button"
              onClick={() => setEnvMode('live')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                envMode === 'live'
                  ? 'bg-[var(--bg-elevated)] text-[var(--brand-accent)] border border-[var(--brand-accent)]/40'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] border border-transparent'
              }`}
            >
              Live
            </button>
          </div>

          {/* Display / Accessibility Popover */}
          <div ref={popoverRef} className="relative">
            <button
              type="button"
              onClick={() => setDisplayOpen((prev) => !prev)}
              aria-label="Display and accessibility preferences"
              aria-expanded={displayOpen}
              aria-haspopup="dialog"
              className={`btn-press p-2 rounded-md border transition-colors cursor-pointer ${
                displayOpen
                  ? 'bg-[var(--bg-elevated)] border-[var(--brand-accent)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
            </button>

            {displayOpen && (
              <div
                role="dialog"
                aria-label="Display preferences"
                className="absolute right-0 top-11 w-64 ops-panel p-4 shadow-2xl space-y-4 text-left z-50"
              >
                <div className="border-b border-[var(--border-subtle)] pb-2.5">
                  <p className="text-sm font-medium text-[var(--text-primary)]">Display preferences</p>
                  <p className="text-xs text-[var(--text-muted)]">Saved automatically for this browser.</p>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[var(--text-secondary)]">Appearance</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['dark', 'light'] as ThemeMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTheme(mode)}
                        className={`py-1.5 text-xs font-medium rounded border capitalize cursor-pointer transition-colors ${
                          theme === mode
                            ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent)] text-[var(--text-primary)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[var(--text-secondary)]">Text scale</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['small', 'medium', 'large'] as FontSize[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setFontSize(size)}
                        className={`py-1.5 text-xs font-medium rounded border capitalize cursor-pointer transition-colors ${
                          fontSize === size
                            ? 'bg-[var(--brand-accent-soft)] border-[var(--brand-accent)] text-[var(--text-primary)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span id="hc-label" className="text-xs font-medium text-[var(--text-secondary)]">
                    High contrast
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={highContrast}
                    aria-labelledby="hc-label"
                    onClick={toggleHighContrast}
                    className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
                      highContrast ? 'bg-[var(--brand-accent)]' : 'bg-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                        highContrast ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-[var(--border-subtle)]" />

          {username && (
            <span className="text-xs font-mono text-[var(--text-secondary)] max-w-[140px] truncate" title={username}>
              {username}
            </span>
          )}

          <button
            type="button"
            onClick={logout}
            className="btn-press px-3 py-1.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Sign out</span>
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="lg:hidden p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-4 shadow-2xl">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-md text-sm font-medium flex items-center gap-2.5 ${
                      isActive
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Runtime mode</span>
            <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setEnvMode('demo')}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  envMode === 'demo' ? 'bg-[var(--bg-elevated)] text-[var(--status-warn)]' : 'text-[var(--text-muted)]'
                }`}
              >
                Sandbox
              </button>
              <button
                type="button"
                onClick={() => setEnvMode('live')}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  envMode === 'live' ? 'bg-[var(--bg-elevated)] text-[var(--brand-accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                Live
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Appearance</span>
            <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  theme === 'dark' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  theme === 'light' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                Light
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">High contrast</span>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              aria-label="Toggle high contrast"
              onClick={toggleHighContrast}
              className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
                highContrast ? 'bg-[var(--brand-accent)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                  highContrast ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs font-mono text-[var(--text-secondary)]">{username || 'Operator'}</span>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                logout();
              }}
              className="btn-press px-3 py-1.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
