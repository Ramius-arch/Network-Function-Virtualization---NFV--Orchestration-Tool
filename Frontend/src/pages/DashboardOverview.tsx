import React from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, ArrowRight, Cpu, Network, RotateCcw, Server, ShieldAlert, Terminal } from 'lucide-react';
import { useEnvironment } from '../context/EnvironmentContext';
import { useOrchestration } from '../context/OrchestrationContext';

const DashboardOverview: React.FC = () => {
  const { envMode } = useEnvironment();
  const {
    vnfs,
    links,
    leases,
    flowRules,
    eventLogs,
    scenario,
    healthScore,
    activeVnfCount,
    faultedCount,
    avgLatencyMs,
    totalAllocatedCores,
    totalAllocatedRamGb,
    resetSandbox,
  } = useOrchestration();

  const statusTone =
    faultedCount > 0 || scenario === 'ddos'
      ? { label: 'Degraded', color: 'text-[var(--status-danger)]', dot: 'bg-[var(--status-danger)]' }
      : scenario === 'failover'
        ? { label: 'Failover active', color: 'text-[var(--status-warn)]', dot: 'bg-[var(--status-warn)]' }
        : { label: 'Nominal', color: 'text-[var(--status-ok)]', dot: 'bg-[var(--status-ok)]' };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-8 text-left">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            Control Plane Overview
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {envMode === 'demo'
              ? 'Browser sandbox active. Provisioning, fault injection, and telemetry changes persist locally.'
              : 'Live mode connected to your REST orchestration backend and Docker VIM provider.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="ops-panel px-3.5 py-2 flex items-center gap-2.5 text-xs font-mono">
            <span className={`w-2 h-2 rounded-full ${statusTone.dot}`} />
            <span className="text-[var(--text-muted)]">Fabric:</span>
            <span className={`font-medium ${statusTone.color}`}>{statusTone.label}</span>
          </div>

          {envMode === 'demo' && (
            <button
              type="button"
              onClick={resetSandbox}
              className="btn-press px-3 py-2 rounded-md bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Reset sandbox</span>
            </button>
          )}
        </div>
      </div>

      {/* Synchronized KPI Strip */}
      <section aria-label="Cluster metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ops-panel p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Cluster health</p>
          <p className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">{healthScore}%</p>
          <p className={`text-xs font-mono ${statusTone.color}`}>
            {faultedCount > 0 ? `${faultedCount} faulted node(s)` : 'Zero active faults'}
          </p>
        </div>

        <div className="ops-panel p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Provisioned VNFs</p>
          <p className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {activeVnfCount} <span className="text-sm font-normal text-[var(--text-muted)]">/ {vnfs.length} total</span>
          </p>
          <p className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
            {links.filter((l) => l.active).length} active topology links
          </p>
        </div>

        <div className="ops-panel p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Allocated compute</p>
          <p className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {totalAllocatedCores} <span className="text-sm font-normal text-[var(--text-muted)]">vCPU</span>
          </p>
          <p className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
            {totalAllocatedRamGb} GB RAM across {leases.length} leases
          </p>
        </div>

        <div className="ops-panel p-5 space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Fabric latency</p>
          <p className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">{avgLatencyMs} ms</p>
          <p className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
            {flowRules.length} SDN forwarding rule(s)
          </p>
        </div>
      </section>

      {/* Balanced 12-Col Operational Workspace Grid (Zero Orphan Cells) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Operational Domains */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NavLink to="/topology" className="ops-panel card-interactive p-5 flex flex-col justify-between gap-5 group">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-accent)]">
                  <Network className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{vnfs.length} nodes</span>
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] pt-1">Network Topology</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Inspect live service chains, wire new paths, inject faults, or deploy nodes directly onto the graph.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-accent)]">
              <span>Open topology graph</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </NavLink>

          <NavLink
            to="/monitoring"
            className="ops-panel card-interactive p-5 flex flex-col justify-between gap-5 group"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-accent)]">
                  <Activity className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)] capitalize">{scenario}</span>
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] pt-1">Telemetry & Simulation</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Track CPU, memory, and normalized Mbps throughput per VNF and run DDoS or failover stress drills.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-accent)]">
              <span>Open telemetry</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </NavLink>

          <NavLink
            to="/provisioning"
            className="ops-panel card-interactive p-5 flex flex-col justify-between gap-5 group"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-accent)]">
                  <Server className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {totalAllocatedCores} vCPU
                </span>
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] pt-1">VNF Provisioning</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Reserve compute quotas, scale existing leases, instantiate container images, or pause running instances.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-accent)]">
              <span>Manage provisioning</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </NavLink>

          <NavLink
            to="/operations"
            className="ops-panel card-interactive p-5 flex flex-col justify-between gap-5 group"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-accent)]">
                  <Terminal className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {flowRules.length} rules
                </span>
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] pt-1">Plane Operations</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Commit control-plane JSON ACLs, install SDN CIDR flow routes, and bridge legacy switch CLI commands.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-accent)]">
              <span>Open operations</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </NavLink>
        </div>

        {/* Right 5 cols: Real Synchronized Audit Event Stream */}
        <div className="lg:col-span-5 ops-panel flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
            <div className="flex items-center gap-2">
              {faultedCount > 0 ? (
                <ShieldAlert className="w-4 h-4 text-[var(--status-danger)]" strokeWidth={1.75} />
              ) : (
                <Cpu className="w-4 h-4 text-[var(--text-secondary)]" strokeWidth={1.75} />
              )}
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Recent operational events</h2>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{eventLogs.length} entries</span>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] max-h-[380px] overflow-y-auto ops-scroll">
            {eventLogs.slice(0, 10).map((entry) => (
              <div key={entry.id} className="px-5 py-3 flex items-start gap-3 text-xs">
                <span
                  className={`font-mono font-semibold shrink-0 w-12 ${
                    entry.level === 'ALERT'
                      ? 'text-[var(--status-danger)]'
                      : entry.level === 'WARN'
                        ? 'text-[var(--status-warn)]'
                        : entry.level === 'OK'
                          ? 'text-[var(--status-ok)]'
                          : 'text-[var(--brand-accent)]'
                  }`}
                >
                  {entry.level}
                </span>
                <div className="min-w-0 flex-grow">
                  <p className="text-[var(--text-primary)] leading-snug">{entry.message}</p>
                  <p className="text-[var(--text-muted)] font-mono mt-0.5 tabular-nums">
                    {entry.source} · {entry.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
