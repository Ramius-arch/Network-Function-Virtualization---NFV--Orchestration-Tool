import React from 'react';
import type { NodeStatus } from '../context/OrchestrationContext';

interface NodeTooltipProps {
  label: string;
  description: string;
  status: NodeStatus;
  metrics?: {
    cpu: string;
    memory: string;
    traffic: string;
  };
  visible: boolean;
  position: { x: number; y: number };
}

const STATUS_COLORS: Record<NodeStatus, string> = {
  active: 'text-[var(--status-ok)]',
  standby: 'text-[var(--text-muted)]',
  warning: 'text-[var(--status-warn)]',
  error: 'text-[var(--status-danger)]',
  paused: 'text-[var(--text-muted)]',
};

const TOOLTIP_WIDTH = 272;
const TOOLTIP_HEIGHT = 156;

const NodeTooltip: React.FC<NodeTooltipProps> = ({ label, description, status, metrics, visible, position }) => {
  if (!visible) return null;

  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;

  const left = Math.min(Math.max(12, position.x + 14), viewportW - TOOLTIP_WIDTH - 12);
  const top = Math.min(Math.max(12, position.y + 14), viewportH - TOOLTIP_HEIGHT - 12);

  return (
    <div
      role="tooltip"
      className="fixed z-50 w-[272px] p-4 ops-panel shadow-2xl pointer-events-none text-left"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      <div className="flex justify-between items-start gap-2 mb-1.5">
        <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">{label}</h4>
        <span className={`text-xs font-mono font-medium capitalize shrink-0 ${STATUS_COLORS[status]}`}>{status}</span>
      </div>
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-3">{description}</p>

      {metrics && (
        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[var(--border-subtle)] font-mono text-xs tabular-nums">
          <div>
            <span className="text-[var(--text-muted)] block text-[11px]">Compute</span>
            <span className="text-[var(--text-primary)]">{metrics.cpu}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block text-[11px]">Memory</span>
            <span className="text-[var(--text-primary)]">{metrics.memory}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block text-[11px]">Traffic</span>
            <span className="text-[var(--text-primary)]">{metrics.traffic}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default NodeTooltip;
