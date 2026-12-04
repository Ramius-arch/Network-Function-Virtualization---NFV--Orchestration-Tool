import React, { useState, useEffect, useRef } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
} from 'chart.js';
import { AlertTriangle, CheckCircle2, Flame } from 'lucide-react';
import { useEnvironment } from '../context/EnvironmentContext';
import { useNotifications } from '../context/NotificationContext';
import { useOrchestration } from '../context/OrchestrationContext';
import { fetchAPI } from '../utils/api';
import {
  VNF_TELEMETRY_PROFILES,
  formatThroughput,
  generateTelemetrySample,
  parseMemoryToPercent,
  parseThroughputToMbps,
  type ScenarioMode,
  type TelemetryPoint,
} from '../utils/metrics';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const SAMPLE_WINDOW = 20;

const buildInitialSeries = (
  functionName: string,
  scenario: ScenarioMode,
  multipliers: { cpu: number; memory: number; traffic: number },
): TelemetryPoint[] => {
  const now = Date.now();
  return Array.from({ length: SAMPLE_WINDOW }, (_, idx) => {
    const ts = new Date(now - (SAMPLE_WINDOW - 1 - idx) * 3000).toISOString();
    return generateTelemetrySample(functionName, scenario, multipliers, ts);
  });
};

const Monitoring: React.FC = () => {
  const { envMode } = useEnvironment();
  const { addAlert } = useNotifications();
  const {
    vnfs,
    eventLogs,
    scenario,
    cpuMultiplier,
    trafficMultiplier,
    memoryMultiplier,
    setScenario,
    setMultipliers,
    appendLog,
  } = useOrchestration();

  const selectableNames = vnfs.length > 0 ? vnfs.map((v) => v.name) : Object.keys(VNF_TELEMETRY_PROFILES);
  const [functionName, setFunctionName] = useState<string>(selectableNames[0] || 'Core Firewall-A');

  const multipliersRef = useRef({
    cpu: cpuMultiplier,
    memory: memoryMultiplier,
    traffic: trafficMultiplier,
  });
  const scenarioRef = useRef<ScenarioMode>(scenario);

  useEffect(() => {
    multipliersRef.current = {
      cpu: cpuMultiplier,
      memory: memoryMultiplier,
      traffic: trafficMultiplier,
    };
  }, [cpuMultiplier, memoryMultiplier, trafficMultiplier]);

  useEffect(() => {
    scenarioRef.current = scenario;
  }, [scenario]);

  const [series, setSeries] = useState<TelemetryPoint[]>(() =>
    buildInitialSeries(functionName, scenario, {
      cpu: cpuMultiplier,
      memory: memoryMultiplier,
      traffic: trafficMultiplier,
    }),
  );

  // Reset history only when the selected VNF changes
  useEffect(() => {
    setSeries(buildInitialSeries(functionName, scenarioRef.current, multipliersRef.current));
  }, [functionName]);

  // Poll / stream samples every 3s without clearing chart history when sliders move
  useEffect(() => {
    let cancelled = false;

    const collectSample = async () => {
      const currentScenario = scenarioRef.current;
      const currentMultipliers = multipliersRef.current;

      if (envMode === 'live') {
        try {
          const data = await fetchAPI<{
            cpuUsage?: string;
            memoryUsage?: string;
            networkThroughput?: string;
            timestamp?: string;
          }>(`/api/monitoring/metrics/${encodeURIComponent(functionName)}`);

          if (cancelled) return;
          const profile = VNF_TELEMETRY_PROFILES[functionName];
          const capacityGb = profile?.memCapacityGb ?? 16;

          const point: TelemetryPoint = {
            timestamp: data.timestamp || new Date().toISOString(),
            cpuPercent: Math.min(100, Math.max(0, parseInt(data.cpuUsage || '0', 10) || 0)),
            memoryPercent: parseMemoryToPercent(data.memoryUsage, capacityGb),
            throughputMbps: parseThroughputToMbps(data.networkThroughput),
          };
          setSeries((prev) => [...prev.slice(-(SAMPLE_WINDOW - 1)), point]);
          return;
        } catch {
          // Fall back smoothly to local sample if backend is unreachable
        }
      }

      if (cancelled) return;
      const sample = generateTelemetrySample(functionName, currentScenario, currentMultipliers);
      setSeries((prev) => [...prev.slice(-(SAMPLE_WINDOW - 1)), sample]);

      if (currentScenario === 'ddos' && sample.cpuPercent >= 90) {
        appendLog(
          'ALERT',
          functionName,
          `CPU saturated at ${sample.cpuPercent}% (${formatThroughput(sample.throughputMbps)}).`,
        );
      }
    };

    const interval = setInterval(collectSample, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [functionName, envMode, appendLog]);

  const handleScenarioChange = (next: ScenarioMode) => {
    setScenario(next);
    if (next === 'nominal') {
      addAlert({
        title: 'Nominal baseline restored',
        type: 'success',
        cause: 'Workload multipliers reset to 1.0x across active functions.',
        nextStep: 'Inspect steady-state throughput on the dual-axis chart.',
      });
    } else if (next === 'ddos') {
      addAlert({
        title: 'DDoS stress drill active',
        type: 'error',
        cause: `Simulated ingress surge (4.2x) applied to ${functionName}.`,
        nextStep: 'Verify rate-limiting policies in Operations or scale resources in Provisioning.',
        link: '/operations',
        linkText: 'Open operations',
      });
    } else {
      addAlert({
        title: 'HA failover drill active',
        type: 'warning',
        cause: `Primary node load drained to standby pair on ${functionName}.`,
        nextStep: 'Review active topology paths to verify standby promotion.',
        link: '/topology',
        linkText: 'Inspect topology',
      });
    }
  };

  const latest = series[series.length - 1];

  const chartData = {
    labels: series.map((pt) => new Date(pt.timestamp).toLocaleTimeString([], { minute: '2-digit', second: '2-digit' })),
    datasets: [
      {
        label: 'CPU (%)',
        data: series.map((pt) => pt.cpuPercent),
        yAxisID: 'y',
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.12)',
        borderWidth: 2,
        tension: 0.25,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
      {
        label: 'Memory (%)',
        data: series.map((pt) => pt.memoryPercent),
        yAxisID: 'y',
        borderColor: '#22C55E',
        backgroundColor: 'transparent',
        borderWidth: 1.75,
        tension: 0.25,
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
      {
        label: 'Throughput (Mbps)',
        data: series.map((pt) => pt.throughputMbps),
        yAxisID: 'y1',
        borderColor: '#F59E0B',
        backgroundColor: 'transparent',
        borderWidth: 1.75,
        borderDash: [4, 3],
        tension: 0.25,
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
    ],
  };

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 220 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'top',
        align: 'start',
        labels: {
          color: '#9EA6B8',
          boxWidth: 12,
          boxHeight: 2,
          padding: 16,
          font: { family: 'Geist Mono, monospace', size: 11 },
        },
      },
      tooltip: {
        backgroundColor: '#111317',
        titleColor: '#F2F4F8',
        bodyColor: '#9EA6B8',
        borderColor: '#323846',
        borderWidth: 1,
        padding: 10,
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#70798C', maxTicksLimit: 8, font: { family: 'Geist Mono, monospace', size: 11 } },
      },
      y: {
        type: 'linear',
        position: 'left',
        min: 0,
        max: 100,
        title: {
          display: true,
          text: 'Utilization (%)',
          color: '#70798C',
          font: { family: 'Geist Mono, monospace', size: 11 },
        },
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#70798C', font: { family: 'Geist Mono, monospace', size: 11 } },
      },
      y1: {
        type: 'linear',
        position: 'right',
        min: 0,
        title: {
          display: true,
          text: 'Throughput (Mbps)',
          color: '#70798C',
          font: { family: 'Geist Mono, monospace', size: 11 },
        },
        grid: { drawOnChartArea: false },
        ticks: { color: '#9EA6B8', font: { family: 'Geist Mono, monospace', size: 11 } },
      },
    },
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Toolbar */}
      <div className="ops-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="telemetry-vnf-select" className="text-xs font-medium text-[var(--text-secondary)]">
            Target VNF
          </label>
          <select
            id="telemetry-vnf-select"
            value={functionName}
            onChange={(e) => setFunctionName(e.target.value)}
            className="ops-input py-1.5 text-sm font-medium cursor-pointer"
          >
            {selectableNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {/* Scenario Switcher */}
        <div role="group" aria-label="Stress test scenarios" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleScenarioChange('nominal')}
            className={`btn-press px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
              scenario === 'nominal'
                ? 'bg-[var(--status-ok)]/10 border-[var(--status-ok)]/40 text-[var(--status-ok)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Nominal</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenarioChange('ddos')}
            className={`btn-press px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
              scenario === 'ddos'
                ? 'bg-[var(--status-danger)]/10 border-[var(--status-danger)]/40 text-[var(--status-danger)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>DDoS Stress</span>
          </button>

          <button
            type="button"
            onClick={() => handleScenarioChange('failover')}
            className={`btn-press px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
              scenario === 'failover'
                ? 'bg-[var(--status-warn)]/10 border-[var(--status-warn)]/40 text-[var(--status-warn)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Failover Drill</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Metrics + Controls, Right Dual-Axis Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-5">
          {/* Live Numeric Readouts */}
          <div className="grid grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-3">
            <div className="ops-panel p-4">
              <span className="text-xs text-[var(--text-muted)] block">CPU</span>
              <span className="text-xl font-semibold tabular-nums text-[var(--text-primary)] mt-1 block">
                {latest ? `${latest.cpuPercent}%` : '--'}
              </span>
            </div>
            <div className="ops-panel p-4">
              <span className="text-xs text-[var(--text-muted)] block">Memory</span>
              <span className="text-xl font-semibold tabular-nums text-[var(--text-primary)] mt-1 block">
                {latest ? `${latest.memoryPercent}%` : '--'}
              </span>
            </div>
            <div className="ops-panel p-4">
              <span className="text-xs text-[var(--text-muted)] block">Throughput</span>
              <span className="text-xl font-semibold tabular-nums text-[var(--text-primary)] mt-1 block">
                {latest ? formatThroughput(latest.throughputMbps) : '--'}
              </span>
            </div>
          </div>

          {/* Workload Multipliers (Sandbox Nominal Mode) */}
          {envMode === 'demo' && scenario === 'nominal' && (
            <div className="ops-panel p-5 space-y-4">
              <div className="pb-2.5 border-b border-[var(--border-subtle)]">
                <h3 className="text-sm font-medium text-[var(--text-primary)]">Workload injection</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Scales incoming samples smoothly without clearing history.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <label htmlFor="slider-traffic" className="text-[var(--text-secondary)]">
                    Traffic multiplier
                  </label>
                  <span className="text-[var(--text-primary)]">{trafficMultiplier.toFixed(1)}x</span>
                </div>
                <input
                  id="slider-traffic"
                  type="range"
                  min="0.5"
                  max="5"
                  step="0.5"
                  value={trafficMultiplier}
                  onChange={(e) => setMultipliers({ traffic: parseFloat(e.target.value) })}
                  className="w-full accent-[var(--brand-accent)] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <label htmlFor="slider-cpu" className="text-[var(--text-secondary)]">
                    CPU workload
                  </label>
                  <span className="text-[var(--text-primary)]">{cpuMultiplier.toFixed(1)}x</span>
                </div>
                <input
                  id="slider-cpu"
                  type="range"
                  min="0.5"
                  max="2.5"
                  step="0.1"
                  value={cpuMultiplier}
                  onChange={(e) => setMultipliers({ cpu: parseFloat(e.target.value) })}
                  className="w-full accent-[var(--brand-accent)] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <label htmlFor="slider-mem" className="text-[var(--text-secondary)]">
                    Memory pressure
                  </label>
                  <span className="text-[var(--text-primary)]">{memoryMultiplier.toFixed(1)}x</span>
                </div>
                <input
                  id="slider-mem"
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={memoryMultiplier}
                  onChange={(e) => setMultipliers({ memory: parseFloat(e.target.value) })}
                  className="w-full accent-[var(--brand-accent)] cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Unified Event Stream */}
          <div className="ops-panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between">
              <h3 className="text-xs font-mono font-medium text-[var(--text-primary)]">telemetry_events.log</h3>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">{eventLogs.length}</span>
            </div>
            <div className="p-4 font-mono text-xs space-y-2.5 max-h-[240px] overflow-y-auto ops-scroll">
              {eventLogs.slice(0, 12).map((entry) => (
                <div key={entry.id} className="leading-relaxed">
                  <span
                    className={`font-semibold mr-2 ${
                      entry.level === 'ALERT'
                        ? 'text-[var(--status-danger)]'
                        : entry.level === 'WARN'
                          ? 'text-[var(--status-warn)]'
                          : entry.level === 'OK'
                            ? 'text-[var(--status-ok)]'
                            : 'text-[var(--brand-accent)]'
                    }`}
                  >
                    [{entry.level}]
                  </span>
                  <span className="text-[var(--text-secondary)]">{entry.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Dual-Axis Chart Panel */}
        <div className="lg:col-span-8 ops-panel p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{functionName} Live Stream</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Left axis: CPU & Memory (%). Right axis: Network throughput normalized to Mbps.
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
              {envMode === 'demo' ? 'Sandbox stream' : 'REST polling'} · 3s interval
            </span>
          </div>

          <div className="h-[380px] sm:h-[420px] w-full">
            <Line data={chartData} options={chartOptions} />
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap justify-between gap-3 text-xs font-mono text-[var(--text-muted)] tabular-nums">
            <span>Rolling window: {SAMPLE_WINDOW} samples (~60s)</span>
            <span>Scenario: {scenario}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Monitoring;
