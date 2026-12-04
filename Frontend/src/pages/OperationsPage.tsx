import React, { useState } from 'react';
import { GitBranch, Network, Terminal } from 'lucide-react';
import ControlPlane from '../components/ControlPlane';
import DataPlane from '../components/DataPlane';
import LegacyIntegration from '../components/LegacyIntegration';
import { useOrchestration } from '../context/OrchestrationContext';

type OperationsTab = 'control' | 'data' | 'legacy';

const TABS: { id: OperationsTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'control', label: 'Control Plane', icon: GitBranch },
  { id: 'data', label: 'Data Plane', icon: Network },
  { id: 'legacy', label: 'Legacy Bridge', icon: Terminal },
];

const OperationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<OperationsTab>('control');
  const { flowRules, avgLatencyMs, faultedCount } = useOrchestration();

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Active Operations
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Configure policy payloads, manage SDN forwarding rules, and bridge legacy switch interfaces.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[var(--text-muted)] block">Flow Rules</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{flowRules.length}</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Sync Latency</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{avgLatencyMs} ms</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Status</span>
            <span
              className={`text-sm font-semibold ${
                faultedCount > 0 ? 'text-[var(--status-danger)]' : 'text-[var(--status-ok)]'
              }`}
            >
              {faultedCount > 0 ? 'Degraded' : 'Nominal'}
            </span>
          </div>
        </div>
      </div>

      {/* Accessible Tab Switcher */}
      <div
        role="tablist"
        aria-label="Operational planes"
        className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`btn-press px-4 py-2 rounded-md text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'control' && <ControlPlane />}
        {activeTab === 'data' && <DataPlane />}
        {activeTab === 'legacy' && <LegacyIntegration />}
      </div>
    </div>
  );
};

export default OperationsPage;
