import React, { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import GlobalToasts from './components/GlobalToasts';
import { useAuth } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { EnvironmentProvider } from './context/EnvironmentContext';
import { NotificationProvider } from './context/NotificationContext';
import { OrchestrationProvider } from './context/OrchestrationContext';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./components/Login'));
const Register = lazy(() => import('./components/Register'));
const DashboardOverview = lazy(() => import('./pages/DashboardOverview'));
const TopologyPage = lazy(() => import('./pages/TopologyPage'));
const MonitoringPage = lazy(() => import('./pages/MonitoringPage'));
const ProvisioningPage = lazy(() => import('./pages/ProvisioningPage'));
const OperationsPage = lazy(() => import('./pages/OperationsPage'));

const PageFallback: React.FC = () => (
  <div className="min-h-[60dvh] flex items-center justify-center p-8">
    <div className="w-full max-w-3xl space-y-4" aria-busy="true" aria-label="Loading view">
      <div className="h-8 w-56 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-32 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
        <div className="h-32 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
        <div className="h-32 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
      </div>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { token, login } = useAuth();
  const navigate = useNavigate();

  if (!token) {
    return (
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/login"
            element={
              <Login
                onLoginSuccess={(t) => {
                  login(t);
                  navigate('/dashboard', { replace: true });
                }}
                onNavigateRegister={() => navigate('/register')}
                onNavigateHome={() => navigate('/')}
              />
            }
          />
          <Route
            path="/register"
            element={
              <Register
                onRegisterSuccess={() => navigate('/login')}
                onNavigateLogin={() => navigate('/login')}
                onNavigateHome={() => navigate('/')}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <Routes>
      {/* Keep public overview standalone so navbars never stack */}
      <Route
        path="/welcome"
        element={
          <Suspense fallback={<PageFallback />}>
            <LandingPage />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={
          <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
            <a
              href="#console-main"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-[var(--text-primary)] focus:text-[var(--bg-canvas)] focus:text-sm focus:font-medium"
            >
              Skip to main content
            </a>
            <Navbar />
            <main id="console-main" className="flex-grow">
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardOverview />} />
                  <Route path="/topology" element={<TopologyPage />} />
                  <Route path="/monitoring" element={<MonitoringPage />} />
                  <Route path="/provisioning" element={<ProvisioningPage />} />
                  <Route path="/operations" element={<OperationsPage />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense>
            </main>
            <GlobalToasts />
          </div>
        }
      />
    </Routes>
  );
};

function App() {
  return (
    <AccessibilityProvider>
      <EnvironmentProvider>
        <NotificationProvider>
          <OrchestrationProvider>
            <HashRouter>
              <AppContent />
            </HashRouter>
          </OrchestrationProvider>
        </NotificationProvider>
      </EnvironmentProvider>
    </AccessibilityProvider>
  );
}

export default App;
