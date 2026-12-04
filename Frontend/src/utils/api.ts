const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

interface JsonRecord {
  [key: string]: unknown;
}

const parseRequestBody = (body?: BodyInit | null): JsonRecord => {
  if (typeof body !== 'string') return {};
  try {
    return JSON.parse(body) as JsonRecord;
  } catch {
    return {};
  }
};

export const buildApiUrl = (endpoint: string): string => {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  if (!API_BASE) {
    return endpoint;
  }
  // When calling an explicit backend host directly, rewrite /api/auth -> /auth
  if (endpoint.startsWith('/api/auth')) {
    return `${API_BASE}${endpoint.replace(/^\/api/, '')}`;
  }
  return `${API_BASE}${endpoint}`;
};

export const fetchAPI = async <T = JsonRecord>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const envMode = localStorage.getItem('atomic_env_mode') || 'demo';

  if (envMode === 'demo') {
    await new Promise((resolve) => setTimeout(resolve, 160));
    const body = parseRequestBody(options.body);

    if (endpoint.includes('/api/monitoring/metrics')) {
      const parts = endpoint.split('/');
      const funcName = decodeURIComponent(parts[parts.length - 1] || 'Firewall');
      return {
        functionName: funcName,
        cpuUsage: `${Math.floor(Math.random() * 26 + 18)}%`,
        memoryUsage: `${(Math.random() * 4 + 3).toFixed(1)}GB`,
        networkThroughput: `${Math.floor(Math.random() * 450 + 750)}Mbps`,
        timestamp: new Date().toISOString(),
      } as T;
    }

    if (endpoint.includes('/api/virtualization-layer/deploy')) {
      return {
        functionName: (body.functionName as string) || 'vnf-instance',
        status: 'deployed',
        instanceId: `vnf-${Math.random().toString(36).slice(2, 8)}`,
      } as T;
    }

    if (endpoint.includes('/api/virtualization-layer/remove')) {
      return {
        functionName: (body.functionName as string) || 'vnf-instance',
        status: 'removed',
      } as T;
    }

    if (endpoint.includes('/api/resource-allocator/allocate')) {
      const resources = (body.resources as JsonRecord) || {};
      return {
        functionName: (body.functionName as string) || 'edge-node',
        allocatedCpu: `${resources.cpu || '4'} vCPU`,
        allocatedMemory: `${resources.memory || '8'} GB`,
        status: 'allocated',
      } as T;
    }

    if (endpoint.includes('/api/resource-allocator/scale')) {
      const isUp = body.scale === 'up';
      return {
        functionName: (body.functionName as string) || 'edge-node',
        allocatedCpu: isUp ? '16 vCPU' : '4 vCPU',
        allocatedMemory: isUp ? '64 GB' : '16 GB',
        status: isUp ? 'scaled_up' : 'scaled_down',
      } as T;
    }

    if (endpoint.includes('/api/control-plane/configure')) {
      return {
        functionName: (body.functionName as string) || 'firewall-v1',
        status: 'configured',
      } as T;
    }

    if (endpoint.includes('/api/control-plane/state')) {
      const parts = endpoint.split('/');
      const funcName = decodeURIComponent(parts[parts.length - 1] || 'firewall-v1');
      return {
        state: {
          node_id: `${funcName}-primary`,
          uptime: '12d 04h 11m',
          policy_version: '2.4.12-sandbox',
          active_sessions: Math.floor(Math.random() * 800 + 240),
          last_sync: new Date().toISOString(),
        },
      } as T;
    }

    if (endpoint.includes('/api/data-plane/route')) {
      return {
        message: `SDN flow rule installed: ${String(body.source || '0.0.0.0/0')} -> ${String(body.destination || 'gateway')}`,
      } as T;
    }

    if (endpoint.includes('/api/data-plane/clear')) {
      return { message: 'Dynamic packet filter table flushed.' } as T;
    }

    if (endpoint.includes('/api/legacy-integration/wrap')) {
      const cmd = String(body.legacyCommand || 'show ip ospf neighbor detail');
      return {
        source: 'Cisco_Nexus_9k-S2',
        status: 'bridged',
        protocols: ['OSPFv2', 'BGP-4'],
        translated_command: cmd,
        execution_status: 'proxy_success',
        timestamp: new Date().toISOString(),
      } as T;
    }

    if (endpoint.includes('/api/legacy-integration/test')) {
      return {
        endpoint: String(body.apiUrl || ''),
        status: 'reachable',
        latency_ms: Math.floor(Math.random() * 11 + 6),
        tls_verified: true,
        timestamp: new Date().toISOString(),
      } as T;
    }

    if (endpoint.includes('/api/network-function')) {
      return [] as unknown as T;
    }
  }

  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(buildApiUrl(endpoint), {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(errorData.message || `API request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
};
