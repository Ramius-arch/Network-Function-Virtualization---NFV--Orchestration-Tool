import React, { useState } from 'react';
import { Pause, Play, Trash2 } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { useOrchestration, type NodeDomain } from '../context/OrchestrationContext';
import { fetchAPI } from '../utils/api';

const VirtualizationLayer: React.FC = () => {
  const { addAlert } = useNotifications();
  const { vnfs, deployVnf, toggleVnfPause, terminateVnf } = useOrchestration();

  const [functionName, setFunctionName] = useState('ids-edge-02');
  const [image, setImage] = useState('atomic/zeek-ids-core:1.9');
  const [role, setRole] = useState<'Firewall' | 'Security' | 'Balancer' | 'Cache'>('Security');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const roleDomain = (r: string): NodeDomain => {
    if (r === 'Firewall' || r === 'Security') return 'security';
    return 'core';
  };

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = functionName.trim();
    const trimmedImage = image.trim();

    if (!trimmedName || !trimmedImage) {
      setError('Both instance name and container image are required.');
      return;
    }

    setLoading(true);
    try {
      await fetchAPI('/api/virtualization-layer/deploy', {
        method: 'POST',
        body: JSON.stringify({ functionName: trimmedName, image: trimmedImage }),
      });

      const created = deployVnf({
        name: trimmedName,
        role,
        domain: roleDomain(role),
        image: trimmedImage,
        cpuCores: 2,
        memoryGb: 4,
      });

      if (!created) {
        setError(`An instance named "${trimmedName}" is already deployed.`);
        return;
      }

      setFunctionName(`${role.toLowerCase()}-${Math.floor(Math.random() * 89 + 10)}`);
      addAlert({
        title: `${created.name} deployed`,
        type: 'success',
        cause: `Container image ${created.image} started and registered in topology.`,
        nextStep: 'Wire traffic links on the Network Topology page.',
        link: '/topology',
        linkText: 'Open topology',
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Deployment failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id: string, name: string) => {
    setLoading(true);
    try {
      await fetchAPI('/api/virtualization-layer/remove', {
        method: 'POST',
        body: JSON.stringify({ functionName: name }),
      });
      terminateVnf(id);
      addAlert({
        title: `${name} terminated`,
        type: 'warning',
        cause: 'Instance stopped and removed from both catalog and topology.',
        nextStep: 'Deploy a replacement instance if service capacity is needed.',
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Termination failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ops-panel p-6 space-y-6 text-left">
      <div className="pb-4 border-b border-[var(--border-subtle)]">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">VNF Hypervisor Instances</h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Instantiate container network functions and manage their lifecycle directly.
        </p>
      </div>

      <form onSubmit={handleDeploy} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="vnf-name" className="block text-xs font-medium text-[var(--text-secondary)]">
              Instance name
            </label>
            <input
              id="vnf-name"
              type="text"
              className="ops-input w-full font-mono"
              value={functionName}
              onChange={(e) => setFunctionName(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vnf-role" className="block text-xs font-medium text-[var(--text-secondary)]">
              Role
            </label>
            <select
              id="vnf-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'Firewall' | 'Security' | 'Balancer' | 'Cache')}
              className="ops-input w-full cursor-pointer"
              disabled={loading}
            >
              <option value="Security">IDS / Security</option>
              <option value="Firewall">Firewall</option>
              <option value="Balancer">Load Balancer</option>
              <option value="Cache">Content Cache</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="vnf-image" className="block text-xs font-medium text-[var(--text-secondary)]">
            Container image
          </label>
          <input
            id="vnf-image"
            type="text"
            className="ops-input w-full font-mono"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            disabled={loading}
          />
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
          {loading ? 'Provisioning...' : 'Deploy VNF instance'}
        </button>
      </form>

      {/* Live Synchronized Instance List */}
      <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium text-[var(--text-secondary)]">Running catalog</h3>
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{vnfs.length} instances</span>
        </div>

        <div className="space-y-2.5 max-h-[300px] overflow-y-auto ops-scroll">
          {vnfs.map((inst) => (
            <div key={inst.id} className="ops-panel-elevated px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      inst.status === 'error'
                        ? 'bg-[var(--status-danger)]'
                        : inst.status === 'warning'
                          ? 'bg-[var(--status-warn)]'
                          : inst.status === 'active'
                            ? 'bg-[var(--status-ok)]'
                            : 'bg-[var(--text-muted)]'
                    }`}
                  />
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">{inst.name}</span>
                  <span className="text-xs font-mono text-[var(--text-muted)] capitalize">{inst.status}</span>
                </div>
                <p className="text-xs font-mono text-[var(--text-muted)] truncate mt-0.5">{inst.image}</p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleVnfPause(inst.id)}
                  aria-label={inst.status === 'paused' ? `Resume ${inst.name}` : `Pause ${inst.name}`}
                  title={inst.status === 'paused' ? 'Resume' : 'Pause'}
                  className="btn-press p-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {inst.status === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleRemove(inst.id, inst.name)}
                  aria-label={`Terminate ${inst.name}`}
                  title="Terminate instance"
                  className="btn-press p-1.5 rounded border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/10 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/20 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VirtualizationLayer;
