import React from 'react';
import Monitoring from '../components/Monitoring';
import { useOrchestration } from '../context/OrchestrationContext';

const MonitoringPage: React.FC = () => {
  const { healthScore, avgLatencyMs, scenario } = useOrchestration();

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Telemetry & Simulation
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Dual-axis utilization and throughput monitoring with interactive workload and incident drills.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[var(--text-muted)] block">Health Score</span>
            <span
              className={`text-sm font-semibold ${
                healthScore < 75
                  ? 'text-[var(--status-danger)]'
                  : healthScore < 90
                    ? 'text-[var(--status-warn)]'
                    : 'text-[var(--status-ok)]'
              }`}
            >
              {healthScore}%
            </span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Avg Latency</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{avgLatencyMs} ms</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Scenario</span>
            <span className="text-sm font-semibold text-[var(--text-primary)] capitalize">{scenario}</span>
          </div>
        </div>
      </div>

      <Monitoring />
    </div>
  );
};

export default MonitoringPage;
