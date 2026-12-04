import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { computeClusterHealth, type ScenarioMode } from '../utils/metrics';

export type NodeDomain = 'ingress' | 'security' | 'core' | 'egress';
export type NodeStatus = 'active' | 'standby' | 'warning' | 'error' | 'paused';

export interface VnfInstance {
  id: string;
  name: string;
  role: string;
  domain: NodeDomain;
  image: string;
  status: NodeStatus;
  cpuCores: number;
  memoryGb: number;
  trafficMbps: number;
  uptime: string;
  description: string;
  position: { x: number; y: number };
  custom?: boolean;
}

export interface TopologyLink {
  id: string;
  source: string;
  target: string;
  active: boolean;
}

export interface ResourceLease {
  id: string;
  functionName: string;
  cpuCores: number;
  memoryGb: number;
  tenant: string;
  status: 'allocated' | 'scaled_up' | 'scaled_down' | 'warning';
  updatedAt: string;
}

export interface DataPlaneRule {
  id: string;
  source: string;
  destination: string;
  protocol: string;
  port: number | string;
  throughput: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'OK' | 'WARN' | 'ALERT';
  source: string;
  message: string;
}

interface OrchestrationContextType {
  vnfs: VnfInstance[];
  links: TopologyLink[];
  leases: ResourceLease[];
  flowRules: DataPlaneRule[];
  eventLogs: AuditLogEntry[];
  scenario: ScenarioMode;
  cpuMultiplier: number;
  trafficMultiplier: number;
  memoryMultiplier: number;
  healthScore: number;
  activeVnfCount: number;
  faultedCount: number;
  avgLatencyMs: number;
  totalAllocatedCores: number;
  totalAllocatedRamGb: number;
  setScenario: (scenario: ScenarioMode) => void;
  setMultipliers: (next: Partial<{ cpu: number; traffic: number; memory: number }>) => void;
  deployVnf: (input: {
    name: string;
    role: string;
    domain: NodeDomain;
    image: string;
    cpuCores: number;
    memoryGb: number;
    description?: string;
  }) => VnfInstance | null;
  toggleVnfFault: (id: string) => VnfInstance | null;
  toggleVnfPause: (id: string) => VnfInstance | null;
  terminateVnf: (idOrName: string) => boolean;
  updateVnfPosition: (id: string, position: { x: number; y: number }) => void;
  addTopologyLink: (source: string, target: string) => void;
  upsertLease: (functionName: string, cpuCores: number, memoryGb: number, tenant?: string) => ResourceLease;
  scaleLease: (functionName: string, direction: 'up' | 'down') => ResourceLease | null;
  addFlowRule: (source: string, destination: string, protocol?: string, port?: number | string) => DataPlaneRule;
  removeFlowRule: (id: string) => void;
  clearFlowRules: () => void;
  appendLog: (level: AuditLogEntry['level'], source: string, message: string) => void;
  resetSandbox: () => void;
}

const STORAGE_KEY = 'atomic_orchestration_state_v2';

const DEFAULT_VNFS: VnfInstance[] = [
  {
    id: 'ext-ingress',
    name: 'Transit Ingress',
    role: 'Transit',
    domain: 'ingress',
    image: 'atomic/bgp-edge-ingress:2.4',
    status: 'active',
    cpuCores: 4,
    memoryGb: 8,
    trafficMbps: 2400,
    uptime: '32d 04h',
    description: 'External transit edge handling BGP peering and ingress packet intake.',
    position: { x: 40, y: 200 },
  },
  {
    id: 'ext-gw',
    name: 'Edge Gateway',
    role: 'Gateway',
    domain: 'ingress',
    image: 'atomic/edge-gw:3.1',
    status: 'active',
    cpuCores: 4,
    memoryGb: 16,
    trafficMbps: 2400,
    uptime: '32d 04h',
    description: 'High-availability L3/L4 edge gateway with DDoS scrubbing policy hooks.',
    position: { x: 260, y: 200 },
  },
  {
    id: 'fw-v1',
    name: 'Core Firewall-A',
    role: 'Firewall',
    domain: 'security',
    image: 'atomic/firewall-fips:2.4.12',
    status: 'active',
    cpuCores: 4,
    memoryGb: 16,
    trafficMbps: 1240,
    uptime: '14d 02h',
    description: 'Primary stateful inspection firewall enforcing east-west and ingress ACLs.',
    position: { x: 500, y: 90 },
  },
  {
    id: 'fw-v2',
    name: 'Core Firewall-B',
    role: 'Firewall',
    domain: 'security',
    image: 'atomic/firewall-fips:2.4.12',
    status: 'standby',
    cpuCores: 4,
    memoryGb: 16,
    trafficMbps: 40,
    uptime: '14d 02h',
    description: 'Warm standby firewall synchronized for sub-second HA failover.',
    position: { x: 500, y: 310 },
  },
  {
    id: 'ids-node',
    name: 'IDS/IPS Cluster',
    role: 'Security',
    domain: 'security',
    image: 'atomic/zeek-ids-core:1.9',
    status: 'warning',
    cpuCores: 8,
    memoryGb: 32,
    trafficMbps: 2100,
    uptime: '09d 18h',
    description: 'Deep packet inspection and signature threat detection engine.',
    position: { x: 740, y: 200 },
  },
  {
    id: 'lb-primary',
    name: 'L7 Load Balancer',
    role: 'Balancer',
    domain: 'core',
    image: 'atomic/envoy-l7:1.31',
    status: 'active',
    cpuCores: 4,
    memoryGb: 8,
    trafficMbps: 1860,
    uptime: '18d 11h',
    description: 'Application-aware L7 proxy balancing internal service chains.',
    position: { x: 980, y: 200 },
  },
  {
    id: 'cache-layer',
    name: 'Global Cache',
    role: 'Cache',
    domain: 'core',
    image: 'atomic/edge-cache:4.0',
    status: 'active',
    cpuCores: 4,
    memoryGb: 64,
    trafficMbps: 840,
    uptime: '27d 06h',
    description: 'In-memory content acceleration tier serving edge POP requests.',
    position: { x: 1220, y: 90 },
  },
  {
    id: 'worker-v1',
    name: 'VNF-Worker-01',
    role: 'Compute',
    domain: 'core',
    image: 'atomic/vnf-worker:2.0',
    status: 'active',
    cpuCores: 4,
    memoryGb: 16,
    trafficMbps: 520,
    uptime: '06d 15h',
    description: 'General-purpose service chain compute node for custom virtual functions.',
    position: { x: 1220, y: 310 },
  },
  {
    id: 'egress-node',
    name: 'Core Egress',
    role: 'Egress',
    domain: 'egress',
    image: 'atomic/nat-egress:2.2',
    status: 'active',
    cpuCores: 2,
    memoryGb: 8,
    trafficMbps: 2180,
    uptime: '32d 04h',
    description: 'Outbound NAT gateway and telemetry flow exporter.',
    position: { x: 1460, y: 200 },
  },
];

const DEFAULT_LINKS: TopologyLink[] = [
  { id: 'e-ingress-gw', source: 'ext-ingress', target: 'ext-gw', active: true },
  { id: 'e-gw-fw1', source: 'ext-gw', target: 'fw-v1', active: true },
  { id: 'e-gw-fw2', source: 'ext-gw', target: 'fw-v2', active: false },
  { id: 'e-fw1-ids', source: 'fw-v1', target: 'ids-node', active: true },
  { id: 'e-fw2-ids', source: 'fw-v2', target: 'ids-node', active: false },
  { id: 'e-ids-lb', source: 'ids-node', target: 'lb-primary', active: true },
  { id: 'e-lb-cache', source: 'lb-primary', target: 'cache-layer', active: true },
  { id: 'e-lb-worker', source: 'lb-primary', target: 'worker-v1', active: true },
  { id: 'e-cache-egress', source: 'cache-layer', target: 'egress-node', active: true },
  { id: 'e-worker-egress', source: 'worker-v1', target: 'egress-node', active: true },
];

const DEFAULT_LEASES: ResourceLease[] = [
  {
    id: 'lease-fw1',
    functionName: 'Core Firewall-A',
    cpuCores: 4,
    memoryGb: 16,
    tenant: 'net-security',
    status: 'allocated',
    updatedAt: '14d ago',
  },
  {
    id: 'lease-lb1',
    functionName: 'L7 Load Balancer',
    cpuCores: 4,
    memoryGb: 8,
    tenant: 'platform-core',
    status: 'allocated',
    updatedAt: '18d ago',
  },
  {
    id: 'lease-ids1',
    functionName: 'IDS/IPS Cluster',
    cpuCores: 8,
    memoryGb: 32,
    tenant: 'net-security',
    status: 'warning',
    updatedAt: '9d ago',
  },
];

const DEFAULT_FLOW_RULES: DataPlaneRule[] = [
  {
    id: 'rte-44',
    source: '192.168.1.0/24',
    destination: '10.20.0.10',
    protocol: 'TCP',
    port: 443,
    throughput: '152 Mbps',
  },
  {
    id: 'rte-12',
    source: '10.10.4.0/24',
    destination: '10.20.8.20',
    protocol: 'RDMA',
    port: 1002,
    throughput: '1.84 Gbps',
  },
  {
    id: 'rte-89',
    source: '10.0.0.0/8',
    destination: '172.16.0.53',
    protocol: 'UDP',
    port: 53,
    throughput: '14 Mbps',
  },
];

const DEFAULT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    timestamp: new Date(Date.now() - 45_000).toLocaleTimeString(),
    level: 'OK',
    source: 'VIM',
    message: 'Synchronized 9 active topology descriptors across control fabric.',
  },
  {
    id: 'log-2',
    timestamp: new Date(Date.now() - 120_000).toLocaleTimeString(),
    level: 'WARN',
    source: 'IDS/IPS',
    message: 'IDS/IPS Cluster inspection queue reached 74% threshold.',
  },
  {
    id: 'log-3',
    timestamp: new Date(Date.now() - 240_000).toLocaleTimeString(),
    level: 'INFO',
    source: 'SDN',
    message: 'Forwarding table committed (3 active flow rules, 0 packet drops).',
  },
];

interface PersistedState {
  vnfs: VnfInstance[];
  links: TopologyLink[];
  leases: ResourceLease[];
  flowRules: DataPlaneRule[];
}

const loadPersistedState = (): PersistedState | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!Array.isArray(parsed.vnfs) || !Array.isArray(parsed.links)) return null;
    return {
      vnfs: parsed.vnfs,
      links: parsed.links,
      leases: Array.isArray(parsed.leases) ? parsed.leases : DEFAULT_LEASES,
      flowRules: Array.isArray(parsed.flowRules) ? parsed.flowRules : DEFAULT_FLOW_RULES,
    };
  } catch {
    return null;
  }
};

const OrchestrationContext = createContext<OrchestrationContextType | undefined>(undefined);

export const OrchestrationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadPersistedState(), []);

  const [vnfs, setVnfs] = useState<VnfInstance[]>(() => initial?.vnfs ?? DEFAULT_VNFS);
  const [links, setLinks] = useState<TopologyLink[]>(() => initial?.links ?? DEFAULT_LINKS);
  const [leases, setLeases] = useState<ResourceLease[]>(() => initial?.leases ?? DEFAULT_LEASES);
  const [flowRules, setFlowRules] = useState<DataPlaneRule[]>(() => initial?.flowRules ?? DEFAULT_FLOW_RULES);
  const [eventLogs, setEventLogs] = useState<AuditLogEntry[]>(DEFAULT_LOGS);

  const [scenario, setScenarioState] = useState<ScenarioMode>('nominal');
  const [cpuMultiplier, setCpuMultiplier] = useState<number>(1);
  const [trafficMultiplier, setTrafficMultiplier] = useState<number>(1);
  const [memoryMultiplier, setMemoryMultiplier] = useState<number>(1);

  useEffect(() => {
    try {
      const payload: PersistedState = { vnfs, links, leases, flowRules };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [vnfs, links, leases, flowRules]);

  const appendLog = useCallback((level: AuditLogEntry['level'], source: string, message: string) => {
    setEventLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString(),
        level,
        source,
        message,
      },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const setScenario = useCallback(
    (next: ScenarioMode) => {
      setScenarioState(next);
      if (next === 'nominal') {
        setCpuMultiplier(1);
        setTrafficMultiplier(1);
        setMemoryMultiplier(1);
        appendLog('OK', 'Telemetry', 'Restored nominal workload baseline across all VNF clusters.');
      } else if (next === 'ddos') {
        appendLog('ALERT', 'Edge Gateway', 'DDoS stress test active: inbound traffic surged 4.2x.');
      } else {
        appendLog('WARN', 'HA Controller', 'Failover drill active: primary firewall drained to warm standby.');
      }
    },
    [appendLog],
  );

  const setMultipliers = useCallback((next: Partial<{ cpu: number; traffic: number; memory: number }>) => {
    if (next.cpu !== undefined) setCpuMultiplier(next.cpu);
    if (next.traffic !== undefined) setTrafficMultiplier(next.traffic);
    if (next.memory !== undefined) setMemoryMultiplier(next.memory);
  }, []);

  const deployVnf = useCallback(
    (input: {
      name: string;
      role: string;
      domain: NodeDomain;
      image: string;
      cpuCores: number;
      memoryGb: number;
      description?: string;
    }): VnfInstance | null => {
      const trimmed = input.name.trim();
      if (!trimmed) return null;
      const slug = trimmed.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      const id = `vnf-${slug}`;

      if (vnfs.some((v) => v.id === id || v.name.toLowerCase() === trimmed.toLowerCase())) {
        return null;
      }

      const customCount = vnfs.filter((v) => v.custom).length;
      const created: VnfInstance = {
        id,
        name: trimmed,
        role: input.role,
        domain: input.domain,
        image: input.image,
        status: 'active',
        cpuCores: input.cpuCores,
        memoryGb: input.memoryGb,
        trafficMbps: 340,
        uptime: '00d 00h',
        description: input.description || `Provisioned ${input.role} instance running ${input.image}.`,
        position: { x: 640 + (customCount % 3) * 220, y: 420 + Math.floor(customCount / 3) * 120 },
        custom: true,
      };

      setVnfs((prev) => [...prev, created]);
      setLeases((prev) => [
        {
          id: `lease-${slug}`,
          functionName: trimmed,
          cpuCores: input.cpuCores,
          memoryGb: input.memoryGb,
          tenant: 'operator',
          status: 'allocated',
          updatedAt: 'just now',
        },
        ...prev,
      ]);
      appendLog('OK', 'Hypervisor', `Provisioned ${trimmed} (${input.cpuCores} vCPU, ${input.memoryGb} GB RAM).`);
      return created;
    },
    [vnfs, appendLog],
  );

  const toggleVnfFault = useCallback(
    (id: string): VnfInstance | null => {
      let updatedNode: VnfInstance | null = null;
      setVnfs((prev) =>
        prev.map((node) => {
          if (node.id !== id) return node;
          const nextStatus: NodeStatus = node.status === 'error' ? 'active' : 'error';
          updatedNode = {
            ...node,
            status: nextStatus,
            trafficMbps: nextStatus === 'error' ? 0 : 480,
          };
          return updatedNode;
        }),
      );
      if (updatedNode) {
        const resolved = updatedNode as VnfInstance;
        setLinks((prev) =>
          prev.map((l) => (l.source === id || l.target === id ? { ...l, active: resolved.status !== 'error' } : l)),
        );
        appendLog(
          resolved.status === 'error' ? 'ALERT' : 'OK',
          'Topology',
          resolved.status === 'error'
            ? `Fault injected on ${resolved.name}; adjacent data links paused.`
            : `${resolved.name} restored to healthy operational state.`,
        );
      }
      return updatedNode;
    },
    [appendLog],
  );

  const toggleVnfPause = useCallback(
    (id: string): VnfInstance | null => {
      let updatedNode: VnfInstance | null = null;
      setVnfs((prev) =>
        prev.map((node) => {
          if (node.id !== id) return node;
          const nextStatus: NodeStatus = node.status === 'paused' ? 'active' : 'paused';
          updatedNode = { ...node, status: nextStatus };
          return updatedNode;
        }),
      );
      if (updatedNode) {
        const resolved = updatedNode as VnfInstance;
        appendLog('INFO', 'Hypervisor', `${resolved.name} transitioned to ${resolved.status}.`);
      }
      return updatedNode;
    },
    [appendLog],
  );

  const terminateVnf = useCallback(
    (idOrName: string): boolean => {
      const target = vnfs.find((v) => v.id === idOrName || v.name.toLowerCase() === idOrName.trim().toLowerCase());
      if (!target) return false;
      setVnfs((prev) => prev.filter((v) => v.id !== target.id));
      setLinks((prev) => prev.filter((l) => l.source !== target.id && l.target !== target.id));
      setLeases((prev) => prev.filter((l) => l.functionName.toLowerCase() !== target.name.toLowerCase()));
      appendLog('WARN', 'Hypervisor', `Terminated ${target.name} and reclaimed ${target.cpuCores} vCPU.`);
      return true;
    },
    [vnfs, appendLog],
  );

  const updateVnfPosition = useCallback((id: string, position: { x: number; y: number }) => {
    setVnfs((prev) => prev.map((v) => (v.id === id ? { ...v, position } : v)));
  }, []);

  const addTopologyLink = useCallback(
    (source: string, target: string) => {
      if (source === target) return;
      const exists = links.some((l) => l.source === source && l.target === target);
      if (exists) return;
      setLinks((prev) => [...prev, { id: `e-${source}-${target}-${Date.now()}`, source, target, active: true }]);
      appendLog('INFO', 'Topology', `Connected data path ${source} -> ${target}.`);
    },
    [links, appendLog],
  );

  const upsertLease = useCallback(
    (functionName: string, cpuCores: number, memoryGb: number, tenant = 'operator'): ResourceLease => {
      const trimmed = functionName.trim();
      const lease: ResourceLease = {
        id: `lease-${Date.now().toString(36)}`,
        functionName: trimmed,
        cpuCores,
        memoryGb,
        tenant,
        status: 'allocated',
        updatedAt: 'just now',
      };
      setLeases((prev) => {
        const idx = prev.findIndex((l) => l.functionName.toLowerCase() === trimmed.toLowerCase());
        if (idx === -1) return [lease, ...prev];
        const copy = [...prev];
        copy[idx] = { ...copy[idx], cpuCores, memoryGb, status: 'allocated', updatedAt: 'just now' };
        return copy;
      });
      setVnfs((prev) =>
        prev.map((v) => (v.name.toLowerCase() === trimmed.toLowerCase() ? { ...v, cpuCores, memoryGb } : v)),
      );
      appendLog('OK', 'Allocator', `Reserved ${cpuCores} vCPU / ${memoryGb} GB RAM for ${trimmed}.`);
      return lease;
    },
    [appendLog],
  );

  const scaleLease = useCallback(
    (functionName: string, direction: 'up' | 'down'): ResourceLease | null => {
      const trimmed = functionName.trim().toLowerCase();
      let result: ResourceLease | null = null;
      setLeases((prev) =>
        prev.map((l) => {
          if (l.functionName.toLowerCase() !== trimmed) return l;
          const nextCpu = direction === 'up' ? Math.min(64, l.cpuCores * 2) : Math.max(1, Math.floor(l.cpuCores / 2));
          const nextMem = direction === 'up' ? Math.min(256, l.memoryGb * 2) : Math.max(2, Math.floor(l.memoryGb / 2));
          result = {
            ...l,
            cpuCores: nextCpu,
            memoryGb: nextMem,
            status: direction === 'up' ? 'scaled_up' : 'scaled_down',
            updatedAt: 'just now',
          };
          return result;
        }),
      );
      if (result) {
        const scaled = result as ResourceLease;
        setVnfs((prev) =>
          prev.map((v) =>
            v.name.toLowerCase() === trimmed ? { ...v, cpuCores: scaled.cpuCores, memoryGb: scaled.memoryGb } : v,
          ),
        );
        appendLog(
          'INFO',
          'Allocator',
          `Scaled ${scaled.functionName} ${direction} to ${scaled.cpuCores} vCPU / ${scaled.memoryGb} GB RAM.`,
        );
      }
      return result;
    },
    [appendLog],
  );

  const addFlowRule = useCallback(
    (source: string, destination: string, protocol = 'TCP', port: number | string = 443): DataPlaneRule => {
      const rule: DataPlaneRule = {
        id: `rte-${Math.floor(Math.random() * 900 + 100)}`,
        source: source.trim(),
        destination: destination.trim(),
        protocol,
        port,
        throughput: `${Math.floor(Math.random() * 380 + 40)} Mbps`,
      };
      setFlowRules((prev) => [rule, ...prev]);
      appendLog('OK', 'Data Plane', `Installed SDN flow ${rule.source} -> ${rule.destination} (${rule.id}).`);
      return rule;
    },
    [appendLog],
  );

  const removeFlowRule = useCallback(
    (id: string) => {
      setFlowRules((prev) => prev.filter((r) => r.id !== id));
      appendLog('INFO', 'Data Plane', `Removed flow rule ${id}.`);
    },
    [appendLog],
  );

  const clearFlowRules = useCallback(() => {
    setFlowRules([]);
    appendLog('WARN', 'Data Plane', 'Flushed all dynamic SDN forwarding table rules.');
  }, [appendLog]);

  const resetSandbox = useCallback(() => {
    setVnfs(DEFAULT_VNFS);
    setLinks(DEFAULT_LINKS);
    setLeases(DEFAULT_LEASES);
    setFlowRules(DEFAULT_FLOW_RULES);
    setScenarioState('nominal');
    setCpuMultiplier(1);
    setTrafficMultiplier(1);
    setMemoryMultiplier(1);
    setEventLogs(DEFAULT_LOGS);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const faultedCount = useMemo(() => vnfs.filter((v) => v.status === 'error').length, [vnfs]);
  const degradedCount = useMemo(() => vnfs.filter((v) => v.status === 'warning').length, [vnfs]);
  const activeVnfCount = useMemo(() => vnfs.filter((v) => v.status === 'active').length, [vnfs]);
  const healthScore = useMemo(
    () => computeClusterHealth(vnfs.length, faultedCount, degradedCount, scenario),
    [vnfs.length, faultedCount, degradedCount, scenario],
  );
  const avgLatencyMs = useMemo(() => {
    const base = 7.4;
    const scenarioAdd = scenario === 'ddos' ? 19.8 : scenario === 'failover' ? 6.2 : 0;
    const faultAdd = faultedCount * 3.5;
    const multiplierAdd = Math.max(0, (trafficMultiplier - 1) * 1.4);
    return Number((base + scenarioAdd + faultAdd + multiplierAdd).toFixed(1));
  }, [scenario, faultedCount, trafficMultiplier]);

  const totalAllocatedCores = useMemo(() => vnfs.reduce((sum, v) => sum + v.cpuCores, 0), [vnfs]);
  const totalAllocatedRamGb = useMemo(() => vnfs.reduce((sum, v) => sum + v.memoryGb, 0), [vnfs]);

  const value = useMemo<OrchestrationContextType>(
    () => ({
      vnfs,
      links,
      leases,
      flowRules,
      eventLogs,
      scenario,
      cpuMultiplier,
      trafficMultiplier,
      memoryMultiplier,
      healthScore,
      activeVnfCount,
      faultedCount,
      avgLatencyMs,
      totalAllocatedCores,
      totalAllocatedRamGb,
      setScenario,
      setMultipliers,
      deployVnf,
      toggleVnfFault,
      toggleVnfPause,
      terminateVnf,
      updateVnfPosition,
      addTopologyLink,
      upsertLease,
      scaleLease,
      addFlowRule,
      removeFlowRule,
      clearFlowRules,
      appendLog,
      resetSandbox,
    }),
    [
      vnfs,
      links,
      leases,
      flowRules,
      eventLogs,
      scenario,
      cpuMultiplier,
      trafficMultiplier,
      memoryMultiplier,
      healthScore,
      activeVnfCount,
      faultedCount,
      avgLatencyMs,
      totalAllocatedCores,
      totalAllocatedRamGb,
      setScenario,
      setMultipliers,
      deployVnf,
      toggleVnfFault,
      toggleVnfPause,
      terminateVnf,
      updateVnfPosition,
      addTopologyLink,
      upsertLease,
      scaleLease,
      addFlowRule,
      removeFlowRule,
      clearFlowRules,
      appendLog,
      resetSandbox,
    ],
  );

  return <OrchestrationContext.Provider value={value}>{children}</OrchestrationContext.Provider>;
};

export const useOrchestration = (): OrchestrationContextType => {
  const context = useContext(OrchestrationContext);
  if (!context) {
    throw new Error('useOrchestration must be used within an OrchestrationProvider');
  }
  return context;
};
