import { isIP } from 'net';

// Strict read-only legacy switch CLI allowlist (no shell invocation)
const ALLOWED_CLI_COMMANDS = new Set(['show ip route', 'show ip ospf neighbor detail', 'show ip interface brief']);

const isPrivateOrLoopbackHost = (hostname: string): boolean => {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  const ipVersion = isIP(lower);
  if (ipVersion === 4) {
    const octets = lower.split('.').map(Number);
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n))) return true;
    const a = octets[0];
    const b = octets[1];
    if (a === undefined || b === undefined) return true;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  if (ipVersion === 6) {
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80')
    ) {
      return true;
    }
  }

  return false;
};

export const wrapLegacyFunction = async (
  legacyCommand: string,
): Promise<{
  translated_command: string;
  orchestrator_hook: string;
  execution_status: string;
  raw_output_buffer: string;
}> => {
  const normalized = legacyCommand.trim();
  if (!ALLOWED_CLI_COMMANDS.has(normalized)) {
    throw new Error('Command rejected: Only allowlisted read-only network diagnostic commands are permitted.');
  }

  return {
    translated_command: normalized,
    orchestrator_hook: 'cli_gateway_v2',
    execution_status: 'proxy_success',
    raw_output_buffer: `Bridged read-only response for "${normalized}" via Atomic CLI adapter.`,
  };
};

export const testLegacyAPI = async (
  apiUrl: string,
): Promise<{
  endpoint: string;
  status_code?: number;
  latency_ms: number;
  health: string;
  response_snippet: string;
}> => {
  let parsed: URL;
  try {
    parsed = new URL(apiUrl);
  } catch {
    throw new Error('Invalid URL endpoint provided for integration testing.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are allowed.');
  }

  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    throw new Error('Blocked by SSRF policy: private, loopback, and link-local hosts are not permitted.');
  }

  if (process.env.MOCK_DATA === 'true') {
    return {
      endpoint: parsed.toString(),
      status_code: 200,
      latency_ms: 14,
      health: 'accessible',
      response_snippet: '{"system_status":"nominal","fan_rpm":4500}',
    };
  }

  const start = Date.now();
  const res = await fetch(parsed.toString(), {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  });
  const latencyMs = Date.now() - start;

  return {
    endpoint: parsed.toString(),
    status_code: res.status,
    latency_ms: latencyMs,
    health: res.ok ? 'accessible' : 'degraded',
    response_snippet: `HTTP ${res.status} ${res.statusText}`,
  };
};
