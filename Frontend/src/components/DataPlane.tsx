import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useEnvironment } from '../context/EnvironmentContext';
import { useOrchestration } from '../context/OrchestrationContext';
import { fetchAPI } from '../utils/api';

const IP_CIDR_REGEX =
  /^(([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\.){3}([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])(\/([0-9]|[1-2][0-9]|3[0-2]))?$/;

const DataPlane: React.FC = () => {
  const { envMode } = useEnvironment();
  const { flowRules, addFlowRule, removeFlowRule, clearFlowRules } = useOrchestration();

  const [source, setSource] = useState('10.0.0.5/32');
  const [destination, setDestination] = useState('172.16.20.100');
  const [protocol, setProtocol] = useState<'TCP' | 'UDP' | 'ICMP'>('TCP');
  const [port, setPort] = useState('443');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRouteTraffic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('');

    if (!IP_CIDR_REGEX.test(source.trim()) || !IP_CIDR_REGEX.test(destination.trim())) {
      setError('Source and destination must be valid IPv4 addresses or CIDR blocks (e.g. 10.0.0.0/24).');
      return;
    }

    setLoading(true);
    try {
      const data = await fetchAPI<{ message?: string }>('/api/data-plane/route', {
        method: 'POST',
        body: JSON.stringify({ source: source.trim(), destination: destination.trim() }),
      });
      addFlowRule(source.trim(), destination.trim(), protocol, port || 'any');
      setStatus(data.message || 'SDN flow rule installed.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Flow installation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleClearTrafficRules = async () => {
    setError('');
    setStatus('');
    setLoading(true);
    try {
      const data = await fetchAPI<{ message?: string }>('/api/data-plane/clear', {
        method: 'POST',
      });
      clearFlowRules();
      setStatus(data.message || 'Dynamic flow rules flushed.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to flush flow table.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ops-panel p-6 space-y-6 text-left">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Data Plane Flow-Bridge</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Install and flush validated IPv4/CIDR forwarding rules across switch tables.
          </p>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          {envMode === 'demo' ? 'Sandbox' : 'Live Netfilter'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleRouteTraffic} className="lg:col-span-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="dp-src" className="block text-xs font-medium text-[var(--text-secondary)]">
              Source IP / CIDR
            </label>
            <input
              id="dp-src"
              type="text"
              placeholder="10.0.0.0/24"
              className="ops-input w-full font-mono"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dp-dst" className="block text-xs font-medium text-[var(--text-secondary)]">
              Destination IP / CIDR
            </label>
            <input
              id="dp-dst"
              type="text"
              placeholder="172.16.20.100"
              className="ops-input w-full font-mono"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="dp-proto" className="block text-xs font-medium text-[var(--text-secondary)]">
                Protocol
              </label>
              <select
                id="dp-proto"
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as 'TCP' | 'UDP' | 'ICMP')}
                className="ops-input w-full cursor-pointer"
                disabled={loading}
              >
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
                <option value="ICMP">ICMP</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="dp-port" className="block text-xs font-medium text-[var(--text-secondary)]">
                Port
              </label>
              <input
                id="dp-port"
                type="number"
                min={1}
                max={65535}
                className="ops-input w-full font-mono tabular-nums"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                disabled={loading}
              />
            </div>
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

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="btn-press w-full py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Installing rule...' : 'Install flow rule'}
            </button>
            <button
              type="button"
              onClick={handleClearTrafficRules}
              disabled={loading || flowRules.length === 0}
              className="btn-press w-full py-2.5 rounded-md bg-[var(--status-danger)]/10 hover:bg-[var(--status-danger)]/20 border border-[var(--status-danger)]/35 text-[var(--status-danger)] text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Flush all dynamic rules
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 ops-panel-elevated p-5 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
            <h3 className="text-xs font-mono font-medium text-[var(--text-secondary)]">Active forwarding matrix</h3>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{flowRules.length} rule(s)</span>
          </div>

          {flowRules.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              Forwarding table is empty. Add a source/destination IPv4 rule on the left.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[320px] overflow-y-auto ops-scroll">
              {flowRules.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-md px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 font-mono">
                    <p className="text-xs text-[var(--text-primary)] truncate">
                      {rule.source} → {rule.destination}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {rule.protocol} · port {rule.port} · {rule.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono text-[var(--brand-accent)] tabular-nums">{rule.throughput}</span>
                    <button
                      type="button"
                      onClick={() => removeFlowRule(rule.id)}
                      aria-label={`Delete flow rule ${rule.id}`}
                      className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataPlane;
