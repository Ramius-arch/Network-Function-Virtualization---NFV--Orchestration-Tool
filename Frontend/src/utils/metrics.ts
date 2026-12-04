export type ScenarioMode = 'nominal' | 'ddos' | 'failover';

export interface TelemetryPoint {
  timestamp: string;
  cpuPercent: number;
  memoryPercent: number;
  throughputMbps: number;
}

export interface VnfTelemetryProfile {
  cpuRange: [number, number];
  memRangePercent: [number, number];
  throughputRangeMbps: [number, number];
  memCapacityGb: number;
}

export const VNF_TELEMETRY_PROFILES: Record<string, VnfTelemetryProfile> = {
  'Core Firewall-A': {
    cpuRange: [24, 42],
    memRangePercent: [32, 48],
    throughputRangeMbps: [950, 1450],
    memCapacityGb: 16,
  },
  'IDS/IPS Cluster': {
    cpuRange: [58, 78],
    memRangePercent: [62, 76],
    throughputRangeMbps: [1600, 2300],
    memCapacityGb: 32,
  },
  'L7 Load Balancer': {
    cpuRange: [18, 34],
    memRangePercent: [28, 40],
    throughputRangeMbps: [1800, 2900],
    memCapacityGb: 8,
  },
  'Global Cache': {
    cpuRange: [10, 22],
    memRangePercent: [54, 68],
    throughputRangeMbps: [650, 1100],
    memCapacityGb: 64,
  },
  'Edge Gateway': {
    cpuRange: [14, 28],
    memRangePercent: [22, 34],
    throughputRangeMbps: [2100, 3200],
    memCapacityGb: 16,
  },
};

/**
 * Normalizes strings like "800Mbps", "1.2Gbps", "2.4Gb/s" into consistent numeric Mbps.
 */
export const parseThroughputToMbps = (raw?: string): number => {
  if (!raw) return 0;
  const numeric = parseFloat(raw);
  if (Number.isNaN(numeric)) return 0;
  const lower = raw.toLowerCase();
  if (lower.includes('gb')) {
    return Math.round(numeric * 1000);
  }
  if (lower.includes('kb')) {
    return Math.round(numeric / 1000);
  }
  return Math.round(numeric);
};

/**
 * Normalizes strings like "4.2GB" or "512MB" into a 0-100 percentage against capacity.
 */
export const parseMemoryToPercent = (raw: string | undefined, capacityGb: number): number => {
  if (!raw || capacityGb <= 0) return 0;
  const numeric = parseFloat(raw);
  if (Number.isNaN(numeric)) return 0;
  const lower = raw.toLowerCase();
  const usedGb = lower.includes('mb') ? numeric / 1024 : numeric;
  return Math.min(100, Math.max(0, Math.round((usedGb / capacityGb) * 100)));
};

export const formatThroughput = (mbps: number): string => {
  if (mbps >= 1000) {
    return `${(mbps / 1000).toFixed(2)} Gbps`;
  }
  return `${Math.round(mbps)} Mbps`;
};

export const generateTelemetrySample = (
  functionName: string,
  scenario: ScenarioMode,
  multipliers: { cpu: number; memory: number; traffic: number },
  timestamp: string = new Date().toISOString(),
): TelemetryPoint => {
  const profile = VNF_TELEMETRY_PROFILES[functionName] ?? {
    cpuRange: [18, 44],
    memRangePercent: [25, 50],
    throughputRangeMbps: [400, 1200],
    memCapacityGb: 16,
  };

  const cpuScale = scenario === 'ddos' ? 2.15 : scenario === 'failover' ? 0.2 : multipliers.cpu;
  const trafficScale = scenario === 'ddos' ? 4.2 : scenario === 'failover' ? 0.08 : multipliers.traffic;
  const memScale = scenario === 'ddos' ? 1.35 : scenario === 'failover' ? 0.65 : multipliers.memory;

  const baseCpu = profile.cpuRange[0] + Math.random() * (profile.cpuRange[1] - profile.cpuRange[0]);
  const baseMem =
    profile.memRangePercent[0] + Math.random() * (profile.memRangePercent[1] - profile.memRangePercent[0]);
  const baseTraffic =
    profile.throughputRangeMbps[0] + Math.random() * (profile.throughputRangeMbps[1] - profile.throughputRangeMbps[0]);

  return {
    timestamp,
    cpuPercent: Math.min(100, Math.max(1, Math.round(baseCpu * cpuScale))),
    memoryPercent: Math.min(100, Math.max(5, Math.round(baseMem * memScale))),
    throughputMbps: Math.max(10, Math.round(baseTraffic * trafficScale)),
  };
};

export const computeClusterHealth = (
  totalNodes: number,
  faultedNodes: number,
  degradedNodes: number,
  scenario: ScenarioMode,
): number => {
  if (totalNodes === 0) return 100;
  const faultPenalty = (faultedNodes / totalNodes) * 55;
  const warnPenalty = (degradedNodes / totalNodes) * 15;
  const scenarioPenalty = scenario === 'ddos' ? 22 : scenario === 'failover' ? 18 : 0;
  return Math.max(12, Math.min(100, Math.round(100 - faultPenalty - warnPenalty - scenarioPenalty)));
};
