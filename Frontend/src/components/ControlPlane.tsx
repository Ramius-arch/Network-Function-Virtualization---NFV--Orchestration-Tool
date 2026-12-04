import React, { useMemo, useState } from 'react';
import { useEnvironment } from '../context/EnvironmentContext';
import { useOrchestration } from '../context/OrchestrationContext';
import { fetchAPI } from '../utils/api';

const DEFAULT_CONFIG = JSON.stringify(
  {
    rules: [
      { id: 101, action: 'deny', src: '0.0.0.0/0', dest: 'db-cluster', port: 5432 },
      { id: 102, action: 'allow', src: '10.0.0.0/24', dest: 'any', port: 'any' },
    ],
    logging: 'enabled',
    threat_intel: 'active-sync',
  },
  null,
  2,
);

const ControlPlane: React.FC = () => {
  const { envMode } = useEnvironment();
  const { vnfs, appendLog } = useOrchestration();

  const [functionName, setFunctionName] = useState(vnfs[2]?.name || 'Core Firewall-A');
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [functionState, setFunctionState] = useState<Record<string, unknown>>({
    node_id: 'fw-v1-primary',
    uptime: '14d 02h 35m',
    policy_version: '2.4.12-stable',
    active_sessions: 1458,
    last_sync: new Date().toISOString(),
  });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const jsonValid = useMemo(() => {
    try {
      JSON.parse(config);
      return true;
    } catch {
      return false;
    }
  }, [config]);

  const handleConfigure = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('');

    let parsedConfig: Record<string, unknown>;
    try {
      parsedConfig = JSON.parse(config) as Record<string, unknown>;
    } catch {
      setError('Invalid JSON payload. Fix syntax errors before committing.');
      return;
    }

    setLoading(true);
    try {
      const data = await fetchAPI<{ functionName?: string }>('/api/control-plane/configure', {
        method: 'POST',
        body: JSON.stringify({ functionName: functionName.trim(), config: parsedConfig }),
      });
      const target = data.functionName || functionName.trim();
      setFunctionState((prev) => ({
        ...prev,
        node_id: target.toLowerCase().replace(/\s+/g, '-'),
        applied_config: parsedConfig,
        last_sync: new Date().toISOString(),
      }));
      setStatus(`Policy committed to ${target}.`);
      appendLog('OK', 'Control Plane', `Committed updated JSON policy to ${target}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Configuration push failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGetState = async () => {
    setError('');
    setStatus('');
    setLoading(true);
    try {
      const data = await fetchAPI<{ state?: Record<string, unknown> }>(
        `/api/control-plane/state/${encodeURIComponent(functionName.trim())}`,
        { method: 'GET' },
      );
      if (data.state) {
        setFunctionState(data.state);
      }
      setStatus(`Operational state queried for ${functionName.trim()}.`);
      appendLog('INFO', 'Control Plane', `Queried state snapshot from ${functionName.trim()}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'State query failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ops-panel p-6 space-y-6 text-left">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Control Plane Policy Manager</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Push structured ACL and routing JSON policies to active virtual functions.
          </p>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          {envMode === 'demo' ? 'Sandbox' : 'Live API'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={handleConfigure} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="cp-target" className="block text-xs font-medium text-[var(--text-secondary)]">
              Target function
            </label>
            <input
              id="cp-target"
              type="text"
              list="vnf-targets"
              className="ops-input w-full font-mono"
              value={functionName}
              onChange={(e) => setFunctionName(e.target.value)}
              disabled={loading}
            />
            <datalist id="vnf-targets">
              {vnfs.map((v) => (
                <option key={v.id} value={v.name} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="cp-json" className="block text-xs font-medium text-[var(--text-secondary)]">
                Policy payload (JSON)
              </label>
              <span
                className={`text-xs font-mono ${jsonValid ? 'text-[var(--status-ok)]' : 'text-[var(--status-danger)]'}`}
              >
                {jsonValid ? 'Valid JSON' : 'Syntax error'}
              </span>
            </div>
            <textarea
              id="cp-json"
              className="ops-input w-full h-64 font-mono text-xs resize-y ops-scroll"
              value={config}
              onChange={(e) => setConfig(e.target.value)}
              disabled={loading}
              spellCheck={false}
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[var(--status-danger)]">
              {error}
            </p>
          )}
          {status && (
            <p role="status" className="text-xs font-mono text-[var(--status-ok)]">
              {status}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={loading || !jsonValid}
              className="btn-press py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Committing...' : 'Commit policy'}
            </button>
            <button
              type="button"
              onClick={handleGetState}
              disabled={loading}
              className="btn-press py-2.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
            >
              Query sensor state
            </button>
          </div>
        </form>

        <div className="ops-panel-elevated p-5 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
            <h3 className="text-xs font-mono font-medium text-[var(--text-secondary)]">Operational state snapshot</h3>
            <span className="text-xs font-mono text-[var(--status-ok)]">Synced</span>
          </div>
          <pre className="text-xs font-mono text-[var(--text-primary)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-md p-4 overflow-auto max-h-[340px] ops-scroll leading-relaxed">
            {JSON.stringify(functionState, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default ControlPlane;
