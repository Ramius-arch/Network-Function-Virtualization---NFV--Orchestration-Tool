import React from 'react';
import NetworkTopology from '../components/NetworkTopology';
import { useOrchestration } from '../context/OrchestrationContext';

const TopologyPage: React.FC = () => {
  const { vnfs, links, activeVnfCount, faultedCount, avgLatencyMs } = useOrchestration();

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Network Topology
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Interactive VNF service chain graph with live fault injection and node lifecycle controls.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[var(--text-muted)] block">Active / Total</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {activeVnfCount} / {vnfs.length}
            </span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Edge Links</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{links.length}</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Latency</span>
            <span
              className={`text-sm font-semibold ${
                faultedCount > 0 ? 'text-[var(--status-warn)]' : 'text-[var(--text-primary)]'
              }`}
            >
              {avgLatencyMs} ms
            </span>
          </div>
        </div>
      </div>

      <NetworkTopology />
    </div>
  );
};

export default TopologyPage;
