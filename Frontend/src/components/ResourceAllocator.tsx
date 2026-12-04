import React, { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useEnvironment } from '../context/EnvironmentContext';
import { useOrchestration } from '../context/OrchestrationContext';
import { fetchAPI } from '../utils/api';

const ResourceAllocator: React.FC = () => {
  const { envMode } = useEnvironment();
  const { leases, upsertLease, scaleLease } = useOrchestration();

  const [functionName, setFunctionName] = useState('edge-compute-01');
  const [cpu, setCpu] = useState('4');
  const [memory, setMemory] = useState('16');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cpuNum = parseInt(cpu, 10);
    const memNum = parseInt(memory, 10);
    if (!functionName.trim()) {
      setError('Enter a target function or workload name.');
      return;
    }
    if (Number.isNaN(cpuNum) || cpuNum < 1 || cpuNum > 64) {
      setError('vCPU count must be between 1 and 64.');
      return;
    }
    if (Number.isNaN(memNum) || memNum < 1 || memNum > 256) {
      setError('Memory quota must be between 1 and 256 GB.');
      return;
    }

    setLoading(true);
    try {
      await fetchAPI('/api/resource-allocator/allocate', {
        method: 'POST',
        body: JSON.stringify({
          functionName: functionName.trim(),
          resources: { cpu: `${cpuNum} Cores`, memory: `${memNum}GB` },
        }),
      });
      const lease = upsertLease(functionName.trim(), cpuNum, memNum);
      setStatus(`Reserved ${lease.cpuCores} vCPU / ${lease.memoryGb} GB RAM for ${lease.functionName}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Allocation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleScale = async (targetName: string, direction: 'up' | 'down') => {
    setError('');
    setLoading(true);
    try {
      await fetchAPI('/api/resource-allocator/scale', {
        method: 'POST',
        body: JSON.stringify({ functionName: targetName, scale: direction }),
      });
      const scaled = scaleLease(targetName, direction);
      if (scaled) {
        setStatus(`Scaled ${scaled.functionName} ${direction} to ${scaled.cpuCores} vCPU / ${scaled.memoryGb} GB RAM.`);
      } else {
        setError(`No active lease found for "${targetName}".`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Scaling failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ops-panel p-6 space-y-6 text-left">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Compute & Memory Leases</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Reserve vCPU and RAM quotas or scale active allocations.
          </p>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          {envMode === 'demo' ? 'Sandbox' : 'Live API'}
        </span>
      </div>

      <form onSubmit={handleAllocate} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="alloc-name" className="block text-xs font-medium text-[var(--text-secondary)]">
            Workload name
          </label>
          <input
            id="alloc-name"
            type="text"
            className="ops-input w-full font-mono"
            value={functionName}
            onChange={(e) => setFunctionName(e.target.value)}
            disabled={loading}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="alloc-cpu" className="block text-xs font-medium text-[var(--text-secondary)]">
              vCPU cores
            </label>
            <input
              id="alloc-cpu"
              type="number"
              min={1}
              max={64}
              className="ops-input w-full font-mono tabular-nums"
              value={cpu}
              onChange={(e) => setCpu(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="alloc-ram" className="block text-xs font-medium text-[var(--text-secondary)]">
              Memory (GB)
            </label>
            <input
              id="alloc-ram"
              type="number"
              min={1}
              max={256}
              className="ops-input w-full font-mono tabular-nums"
              value={memory}
              onChange={(e) => setMemory(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-[var(--status-danger)]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-press w-full py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Updating lease...' : 'Reserve resources'}
        </button>
      </form>

      {status && (
        <div role="status" className="ops-panel-elevated px-3.5 py-2.5 text-xs font-mono text-[var(--status-ok)]">
          {status}
        </div>
      )}

      {/* Active Lease Registry */}
      <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium text-[var(--text-secondary)]">Active leases</h3>
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{leases.length} total</span>
        </div>

        {leases.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4 text-center ops-panel-elevated">
            No active leases. Reserve compute above to allocate capacity.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto ops-scroll">
            {leases.map((lease) => (
              <div key={lease.id} className="ops-panel-elevated px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{lease.functionName}</p>
                  <p className="text-xs font-mono text-[var(--text-muted)] tabular-nums mt-0.5">
                    {lease.cpuCores} vCPU · {lease.memoryGb} GB · {lease.tenant}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleScale(lease.functionName, 'up')}
                    aria-label={`Scale up ${lease.functionName}`}
                    title="Scale up 2x"
                    className="btn-press p-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleScale(lease.functionName, 'down')}
                    aria-label={`Scale down ${lease.functionName}`}
                    title="Scale down 0.5x"
                    className="btn-press p-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ResourceAllocator;
