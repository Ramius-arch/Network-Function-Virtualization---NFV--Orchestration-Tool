import React from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import type { NodeDomain, NodeStatus } from '../context/OrchestrationContext';

export interface VnfNodeData extends Record<string, unknown> {
  label: string;
  role: string;
  domain: NodeDomain;
  status: NodeStatus;
  cpu: string;
  memory: string;
  traffic: string;
  description: string;
  selected?: boolean;
}

export type VnfFlowNode = Node<VnfNodeData, 'vnf'>;

const DOMAIN_BADGE: Record<NodeDomain, string> = {
  ingress: 'text-[#93C5FD] border-[#3B82F6]/30 bg-[#3B82F6]/10',
  security: 'text-[#FCD34D] border-[#F59E0B]/30 bg-[#F59E0B]/10',
  core: 'text-[#D1D5DB] border-[#4B5563]/40 bg-[#374151]/30',
  egress: 'text-[#86EFAC] border-[#22C55E]/30 bg-[#22C55E]/10',
};

const STATUS_DOT: Record<NodeStatus, string> = {
  active: 'bg-[var(--status-ok)]',
  standby: 'bg-[var(--text-muted)]',
  warning: 'bg-[var(--status-warn)]',
  error: 'bg-[var(--status-danger)]',
  paused: 'bg-[var(--text-muted)]',
};

const VnfNode: React.FC<NodeProps<VnfFlowNode>> = ({ data, selected }) => {
  const isError = data.status === 'error';
  const isStandby = data.status === 'standby' || data.status === 'paused';

  return (
    <div
      className={`w-[184px] rounded-lg px-3.5 py-2.5 text-left transition-colors ${
        selected
          ? 'bg-[var(--bg-elevated)] border-2 border-[var(--brand-accent)]'
          : isError
            ? 'bg-[var(--bg-surface)] border border-[var(--status-danger)]'
            : isStandby
              ? 'bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] opacity-80'
              : 'bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[#4b5568]'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-[var(--bg-elevated)] !border !border-[var(--border-strong)]"
      />

      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className={`text-[11px] font-mono px-1.5 py-0.5 rounded border capitalize ${DOMAIN_BADGE[data.domain]}`}>
          {data.role}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-secondary)]">
          <span className={`w-2 h-2 rounded-full ${STATUS_DOT[data.status]}`} />
        </span>
      </div>

      <p className="text-sm font-medium text-[var(--text-primary)] truncate">{data.label}</p>

      <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)] tabular-nums">
        <span>{data.cpu}</span>
        <span>{data.traffic}</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-[var(--bg-elevated)] !border !border-[var(--border-strong)]"
      />
    </div>
  );
};

export default VnfNode;
