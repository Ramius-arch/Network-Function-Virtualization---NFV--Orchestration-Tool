import { describe, it, expect } from '@jest/globals';
import { testLegacyAPI, wrapLegacyFunction } from '../../src/services/legacyIntegration';
import { DockerVIMProvider } from '../../src/services/vim/dockerVIM';

describe('Backend Security Hardening', () => {
  it('blocks SSRF probes targeting loopback or cloud metadata endpoints', async () => {
    await expect(testLegacyAPI('http://127.0.0.1:3000/health')).rejects.toThrow(/SSRF/i);
    await expect(testLegacyAPI('http://169.254.169.254/latest/meta-data/')).rejects.toThrow(/SSRF/i);
    await expect(testLegacyAPI('http://localhost:5432')).rejects.toThrow(/SSRF/i);
  });

  it('rejects non-allowlisted CLI commands', async () => {
    await expect(wrapLegacyFunction('rm -rf /')).rejects.toThrow(/rejected/i);
    const ok = await wrapLegacyFunction('show ip route');
    expect(ok.execution_status).toBe('proxy_success');
  });

  it('rejects malformed Docker container names with path traversal characters', async () => {
    const vim = new DockerVIMProvider();
    await expect(vim.deployVNF('../../prune', 'nginx:alpine')).rejects.toThrow(/Invalid functionName/i);
    await expect(vim.terminateVNF('bad/name?force=1')).rejects.toThrow(/Invalid functionName/i);
  });
});
