import React from 'react';
import ResourceAllocator from '../components/ResourceAllocator';
import VirtualizationLayer from '../components/VirtualizationLayer';
import { useOrchestration } from '../context/OrchestrationContext';

const ProvisioningPage: React.FC = () => {
  const { totalAllocatedCores, totalAllocatedRamGb, vnfs } = useOrchestration();

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            System Provisioning
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Allocate compute leases and deploy containerized virtual network functions.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[var(--text-muted)] block">Allocated vCPU</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{totalAllocatedCores} cores</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Memory Pool</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{totalAllocatedRamGb} GB</span>
          </div>
          <div className="h-7 w-px bg-[var(--border-subtle)]" />
          <div>
            <span className="text-[var(--text-muted)] block">Instances</span>
            <span className="text-sm font-semibold text-[var(--text-primary)]">{vnfs.length}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <ResourceAllocator />
        <VirtualizationLayer />
      </div>
    </div>
  );
};

export default ProvisioningPage;
