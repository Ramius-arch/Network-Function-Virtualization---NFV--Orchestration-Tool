import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught render error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="ops-panel max-w-lg w-full p-8 space-y-5 text-left">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/30 flex items-center justify-center text-[var(--status-danger)]">
                <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
              </span>
              <div>
                <h1 className="text-lg font-semibold text-[var(--text-primary)]">Console encountered an error</h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  The active view failed to render cleanly. Reload to restore your session.
                </p>
              </div>
            </div>

            {import.meta.env.DEV && this.state.error && (
              <details className="ops-panel-elevated p-3 text-xs font-mono text-[var(--text-secondary)]">
                <summary className="cursor-pointer text-[var(--text-primary)] font-medium">Error details</summary>
                <pre className="whitespace-pre-wrap break-words mt-2 text-[var(--status-danger)]">
                  {this.state.error.message}
                </pre>
                {this.state.error.stack && (
                  <pre className="whitespace-pre-wrap break-words mt-2 text-[var(--text-muted)]">
                    {this.state.error.stack}
                  </pre>
                )}
              </details>
            )}

            <button
              type="button"
              onClick={this.handleReload}
              className="btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
              <span>Reload console</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
