import React, { useState } from 'react';
import { useEnvironment } from '../context/EnvironmentContext';
import { useOrchestration } from '../context/OrchestrationContext';
import { fetchAPI } from '../utils/api';

const PRESET_COMMANDS = ['show ip ospf neighbor detail', 'show ip route', 'show ip interface brief'];

const LegacyIntegration: React.FC = () => {
  const { envMode } = useEnvironment();
  const { appendLog } = useOrchestration();

  const [legacyCommand, setLegacyCommand] = useState(PRESET_COMMANDS[0]);
  const [apiUrl, setApiUrl] = useState('https://api.github.com/status');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [response, setResponse] = useState<Record<string, unknown>>({
    source: 'Cisco_Nexus_9k-S2',
    status: 'established',
    protocols: ['OSPFv2', 'BGP-4'],
    neighbors: [
      { id: '10.0.1.5', priority: 100, state: 'FULL/DR', uptime: '48w 3d' },
      { id: '10.0.1.22', priority: 0, state: 'FULL/BACKUP', uptime: '2w 1d' },
    ],
  });
  const [loading, setLoading] = useState(false);

  const handleWrapLegacyCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('');
    if (!legacyCommand.trim()) return;

    setLoading(true);
    try {
      const data = await fetchAPI<Record<string, unknown>>('/api/legacy-integration/wrap', {
        method: 'POST',
        body: JSON.stringify({ legacyCommand: legacyCommand.trim() }),
      });
      setResponse(data);
      setStatus(`Translated CLI command: ${legacyCommand.trim()}`);
      appendLog('INFO', 'Legacy Bridge', `Executed CLI wrapper for "${legacyCommand.trim()}".`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'CLI command rejected.');
    } finally {
      setLoading(false);
    }
  };

  const handleTestLegacyApi = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('');
    if (!apiUrl.trim()) return;

    setLoading(true);
    try {
      const data = await fetchAPI<Record<string, unknown>>('/api/legacy-integration/test', {
        method: 'POST',
        body: JSON.stringify({ apiUrl: apiUrl.trim() }),
      });
      setResponse(data);
      setStatus(`Endpoint probe completed for ${apiUrl.trim()}`);
      appendLog('INFO', 'Legacy Bridge', `Probed external REST endpoint ${apiUrl.trim()}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Endpoint probe failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ops-panel p-6 space-y-6 text-left">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Legacy Hardware Bridge</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Encapsulate allowlisted switch CLI queries and probe external legacy REST adapters.
          </p>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          {envMode === 'demo' ? 'Sandbox' : 'Live Bridge'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-5">
          <form onSubmit={handleWrapLegacyCommand} className="ops-panel-elevated p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-medium text-[var(--text-primary)]">CLI Command Wrapper</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Allowlisted read-only Cisco/Juniper diagnostic commands translated to JSON.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => setLegacyCommand(cmd)}
                  className="px-2.5 py-1 rounded text-xs font-mono bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="legacy-cli" className="block text-xs font-medium text-[var(--text-secondary)]">
                CLI command
              </label>
              <input
                id="legacy-cli"
                type="text"
                className="ops-input w-full font-mono"
                value={legacyCommand}
                onChange={(e) => setLegacyCommand(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !legacyCommand.trim()}
              className="btn-press w-full py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Executing...' : 'Translate CLI command'}
            </button>
          </form>

          <form onSubmit={handleTestLegacyApi} className="ops-panel-elevated p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-medium text-[var(--text-primary)]">REST Endpoint Adapter</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Probe public HTTP/HTTPS management endpoints (private/link-local IPs blocked).
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="legacy-url" className="block text-xs font-medium text-[var(--text-secondary)]">
                Endpoint URL
              </label>
              <input
                id="legacy-url"
                type="url"
                className="ops-input w-full font-mono"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !apiUrl.trim()}
              className="btn-press w-full py-2.5 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Probing...' : 'Probe REST endpoint'}
            </button>
          </form>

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
        </div>

        <div className="ops-panel-elevated p-5 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
            <h3 className="text-xs font-mono font-medium text-[var(--text-secondary)]">Bridge response payload</h3>
            <span className="text-xs font-mono text-[var(--text-muted)]">JSON</span>
          </div>
          <pre className="text-xs font-mono text-[var(--text-primary)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-md p-4 overflow-auto max-h-[420px] ops-scroll leading-relaxed">
            {JSON.stringify(response, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default LegacyIntegration;
