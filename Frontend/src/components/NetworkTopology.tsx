import React, { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  MarkerType,
  type Connection,
  type Edge,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertTriangle, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import NodeTooltip from './NodeTooltip';
import VnfNode, { type VnfFlowNode } from './VnfNode';
import { useOrchestration, type NodeDomain, type VnfInstance } from '../context/OrchestrationContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { useNotifications } from '../context/NotificationContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { formatThroughput } from '../utils/metrics';

const NODE_TYPES = { vnf: VnfNode };

const ROLE_TO_DOMAIN: Record<string, NodeDomain> = {
  Firewall: 'security',
  IDS: 'security',
  Router: 'ingress',
  Balancer: 'core',
  Cache: 'core',
};

const NetworkTopology: React.FC = () => {
  const { envMode } = useEnvironment();
  const { addAlert } = useNotifications();
  const { theme } = useAccessibility();
  const { vnfs, links, faultedCount, deployVnf, toggleVnfFault, terminateVnf, updateVnfPosition, addTopologyLink } =
    useOrchestration();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ vnf: VnfInstance; x: number; y: number } | null>(null);

  const [spawnType, setSpawnType] = useState<'Firewall' | 'Router' | 'Cache' | 'Balancer'>('Firewall');
  const [spawnName, setSpawnName] = useState('vnf-edge-fw-02');
  const [spawnCpu, setSpawnCpu] = useState('2');
  const [spawnMem, setSpawnMem] = useState('4');
  const [formError, setFormError] = useState('');

  const flowNodes = useMemo<VnfFlowNode[]>(
    () =>
      vnfs.map((v) => ({
        id: v.id,
        type: 'vnf',
        position: v.position,
        selected: v.id === selectedId,
        data: {
          label: v.name,
          role: v.role,
          domain: v.domain,
          status: v.status,
          cpu: `${v.cpuCores} vCPU`,
          memory: `${v.memoryGb} GB`,
          traffic: v.status === 'error' ? 'Offline' : formatThroughput(v.trafficMbps),
          description: v.description,
        },
      })),
    [vnfs, selectedId],
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      links.map((link) => {
        const sourceVnf = vnfs.find((v) => v.id === link.source);
        const targetVnf = vnfs.find((v) => v.id === link.target);
        const hasError = sourceVnf?.status === 'error' || targetVnf?.status === 'error';
        const stroke = hasError ? '#EF4444' : link.active ? '#3B82F6' : '#323846';
        return {
          id: link.id,
          source: link.source,
          target: link.target,
          animated: link.active && !hasError,
          style: {
            stroke,
            strokeWidth: hasError ? 2 : 1.5,
            strokeDasharray: !link.active && !hasError ? '4 4' : undefined,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 14,
            height: 14,
          },
        };
      }),
    [links, vnfs],
  );

  const selectedVnf = useMemo(() => vnfs.find((v) => v.id === selectedId) ?? null, [vnfs, selectedId]);

  const onNodesChange = useCallback(
    (changes: NodeChange<VnfFlowNode>[]) => {
      changes.forEach((change) => {
        if (change.type === 'position' && change.position) {
          updateVnfPosition(change.id, change.position);
        }
      });
    },
    [updateVnfPosition],
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        addTopologyLink(params.source, params.target);
      }
    },
    [addTopologyLink],
  );

  const handleSpawnNode = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cpuNum = parseInt(spawnCpu, 10);
    const memNum = parseInt(spawnMem, 10);

    if (!spawnName.trim()) {
      setFormError('Enter a unique instance name.');
      return;
    }
    if (Number.isNaN(cpuNum) || cpuNum < 1 || cpuNum > 64) {
      setFormError('vCPU must be between 1 and 64.');
      return;
    }
    if (Number.isNaN(memNum) || memNum < 1 || memNum > 256) {
      setFormError('Memory must be between 1 and 256 GB.');
      return;
    }

    const created = deployVnf({
      name: spawnName.trim(),
      role: spawnType,
      domain: ROLE_TO_DOMAIN[spawnType] ?? 'core',
      image: `atomic/vnf-${spawnType.toLowerCase()}:2.1`,
      cpuCores: cpuNum,
      memoryGb: memNum,
    });

    if (!created) {
      setFormError(`An instance named "${spawnName.trim()}" already exists.`);
      return;
    }

    setSelectedId(created.id);
    setSpawnName(`vnf-${spawnType.toLowerCase()}-${Math.floor(Math.random() * 89 + 10)}`);

    addAlert({
      title: `${spawnType} deployed`,
      type: 'success',
      cause: `Provisioned ${created.name} (${cpuNum} vCPU, ${memNum} GB RAM) onto the topology canvas.`,
      nextStep: 'Drag from a node handle to wire traffic paths to this instance.',
    });
  };

  const handleToggleFault = () => {
    if (!selectedVnf) return;
    const updated = toggleVnfFault(selectedVnf.id);
    if (!updated) return;

    if (updated.status === 'error') {
      addAlert({
        title: `Fault injected on ${updated.name}`,
        type: 'error',
        cause: 'Connected forwarding paths were paused to simulate packet loss.',
        nextStep: 'Restore the node here or inspect health impact in Telemetry.',
        link: '/monitoring',
        linkText: 'View telemetry impact',
      });
    } else {
      addAlert({
        title: `${updated.name} restored`,
        type: 'success',
        cause: 'Node health recovered and connected forwarding paths resumed.',
        nextStep: 'Verify normal latency on the Overview screen.',
      });
    }
  };

  const handleTerminate = () => {
    if (!selectedVnf) return;
    const name = selectedVnf.name;
    if (terminateVnf(selectedVnf.id)) {
      setSelectedId(null);
      addAlert({
        title: `${name} terminated`,
        type: 'warning',
        cause: 'Instance removed from topology and associated compute lease reclaimed.',
        nextStep: 'Deploy a replacement VNF from this panel or Provisioning.',
      });
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[620px] ops-panel overflow-hidden">
      {/* Left Graph Canvas */}
      <div className="flex-grow flex flex-col min-w-0 bg-[var(--bg-canvas)]">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-mono text-[var(--text-secondary)]">
            <span
              className={`w-2 h-2 rounded-full ${
                faultedCount > 0 ? 'bg-[var(--status-danger)]' : 'bg-[var(--status-ok)]'
              }`}
            />
            <span>{envMode === 'demo' ? 'Sandbox topology' : 'Live topology'}</span>
            <span className="text-[var(--text-muted)]">· Drag handles to connect nodes</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-ok)]" /> Active
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-warn)]" /> Warning
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-danger)]" /> Fault
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--text-muted)]" /> Standby
            </span>
          </div>
        </div>

        <div className="flex-grow min-h-[500px] relative">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedId(node.id)}
            onPaneClick={() => setSelectedId(null)}
            onNodeMouseEnter={(e, node) => {
              const found = vnfs.find((v) => v.id === node.id);
              if (found) setHovered({ vnf: found, x: e.clientX, y: e.clientY });
            }}
            onNodeMouseLeave={() => setHovered(null)}
            fitView
            colorMode={theme}
            minZoom={0.25}
            maxZoom={1.5}
          >
            <Controls />
            <MiniMap
              className="!bg-[var(--bg-surface)] !border !border-[var(--border-subtle)] !rounded-lg"
              nodeStrokeColor={(n) => {
                const status = (n.data as VnfFlowNode['data'])?.status;
                if (status === 'error') return '#EF4444';
                if (status === 'warning') return '#F59E0B';
                return '#3B82F6';
              }}
              nodeColor="#2B3240"
              maskColor="rgba(9, 10, 12, 0.52)"
            />
            <Background color="#222630" gap={28} size={1} variant={BackgroundVariant.Dots} />
          </ReactFlow>
        </div>

        <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[var(--text-secondary)] tabular-nums">
          <div className="flex flex-wrap gap-5">
            <span>Nodes: {vnfs.length}</span>
            <span>Active links: {links.filter((l) => l.active).length}</span>
            <span>Faults: {faultedCount}</span>
          </div>
          <span className={faultedCount > 0 ? 'text-[var(--status-danger)] font-medium' : 'text-[var(--status-ok)]'}>
            {faultedCount > 0 ? `Degraded (${faultedCount} faulted)` : 'Fabric stability: Optimal'}
          </span>
        </div>
      </div>

      {/* Right Inspector & Deployment Console (Works in BOTH Sandbox & Live modes) */}
      <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-6 text-left shrink-0">
        {selectedVnf ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">{selectedVnf.name}</h3>
                <p className="text-xs font-mono text-[var(--text-muted)] truncate mt-0.5">{selectedVnf.image}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close node inspector"
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{selectedVnf.description}</p>

            <dl className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div className="ops-panel-elevated p-3">
                <dt className="text-[var(--text-muted)]">Status</dt>
                <dd
                  className={`font-medium capitalize mt-1 ${
                    selectedVnf.status === 'error'
                      ? 'text-[var(--status-danger)]'
                      : selectedVnf.status === 'warning'
                        ? 'text-[var(--status-warn)]'
                        : 'text-[var(--status-ok)]'
                  }`}
                >
                  {selectedVnf.status}
                </dd>
              </div>
              <div className="ops-panel-elevated p-3">
                <dt className="text-[var(--text-muted)]">Traffic</dt>
                <dd className="text-[var(--text-primary)] mt-1">
                  {selectedVnf.status === 'error' ? 'Offline' : formatThroughput(selectedVnf.trafficMbps)}
                </dd>
              </div>
              <div className="ops-panel-elevated p-3">
                <dt className="text-[var(--text-muted)]">Compute</dt>
                <dd className="text-[var(--text-primary)] mt-1">{selectedVnf.cpuCores} vCPU</dd>
              </div>
              <div className="ops-panel-elevated p-3">
                <dt className="text-[var(--text-muted)]">Memory</dt>
                <dd className="text-[var(--text-primary)] mt-1">{selectedVnf.memoryGb} GB</dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleToggleFault}
                className={`btn-press w-full py-2.5 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 border cursor-pointer ${
                  selectedVnf.status === 'error'
                    ? 'bg-[var(--status-ok)]/10 border-[var(--status-ok)]/40 text-[var(--status-ok)] hover:bg-[var(--status-ok)]/15'
                    : 'bg-[var(--status-warn)]/10 border-[var(--status-warn)]/40 text-[var(--status-warn)] hover:bg-[var(--status-warn)]/15'
                }`}
              >
                {selectedVnf.status === 'error' ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore node</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Inject fault</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleTerminate}
                className="btn-press w-full py-2.5 px-3 rounded-md bg-[var(--status-danger)]/10 hover:bg-[var(--status-danger)]/20 border border-[var(--status-danger)]/35 text-[var(--status-danger)] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Terminate node</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSpawnNode} className="space-y-4">
            <div className="pb-3 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Deploy virtual node</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Add a VNF instance to the topology or click any existing node to inspect it.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="spawn-type" className="block text-xs font-medium text-[var(--text-secondary)]">
                Function role
              </label>
              <select
                id="spawn-type"
                value={spawnType}
                onChange={(e) => {
                  const next = e.target.value as 'Firewall' | 'Router' | 'Cache' | 'Balancer';
                  setSpawnType(next);
                  setSpawnName(`vnf-${next.toLowerCase()}-${Math.floor(Math.random() * 89 + 10)}`);
                }}
                className="ops-input w-full cursor-pointer"
              >
                <option value="Firewall">Firewall</option>
                <option value="Router">Access Router</option>
                <option value="Cache">Content Cache</option>
                <option value="Balancer">Load Balancer</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="spawn-name" className="block text-xs font-medium text-[var(--text-secondary)]">
                Instance name
              </label>
              <input
                id="spawn-name"
                type="text"
                value={spawnName}
                onChange={(e) => setSpawnName(e.target.value)}
                className="ops-input w-full font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="spawn-cpu" className="block text-xs font-medium text-[var(--text-secondary)]">
                  vCPU
                </label>
                <input
                  id="spawn-cpu"
                  type="number"
                  min={1}
                  max={64}
                  value={spawnCpu}
                  onChange={(e) => setSpawnCpu(e.target.value)}
                  className="ops-input w-full font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="spawn-mem" className="block text-xs font-medium text-[var(--text-secondary)]">
                  Memory (GB)
                </label>
                <input
                  id="spawn-mem"
                  type="number"
                  min={1}
                  max={256}
                  value={spawnMem}
                  onChange={(e) => setSpawnMem(e.target.value)}
                  className="ops-input w-full font-mono tabular-nums"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-[var(--status-danger)]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="btn-press w-full py-2.5 rounded-md bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Add node to graph</span>
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
          <div className="ops-panel-elevated p-3">
            <span className="text-[var(--text-muted)] block">Faulted</span>
            <span className="text-base font-semibold text-[var(--text-primary)] mt-0.5 block">{faultedCount}</span>
          </div>
          <div className="ops-panel-elevated p-3">
            <span className="text-[var(--text-muted)] block">Custom VNFs</span>
            <span className="text-base font-semibold text-[var(--text-primary)] mt-0.5 block">
              {vnfs.filter((v) => v.custom).length}
            </span>
          </div>
        </div>
      </aside>

      {hovered && (
        <NodeTooltip
          label={hovered.vnf.name}
          description={hovered.vnf.description}
          status={hovered.vnf.status}
          metrics={{
            cpu: `${hovered.vnf.cpuCores} vCPU`,
            memory: `${hovered.vnf.memoryGb} GB`,
            traffic: hovered.vnf.status === 'error' ? 'Offline' : formatThroughput(hovered.vnf.trafficMbps),
          }}
          visible
          position={{ x: hovered.x, y: hovered.y }}
        />
      )}
    </div>
  );
};

export default NetworkTopology;
