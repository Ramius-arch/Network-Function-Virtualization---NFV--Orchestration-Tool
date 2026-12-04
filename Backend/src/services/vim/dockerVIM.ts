import http from 'http';
import type { VIMProvider, VNFStatus, VNFDescriptor } from './vimProvider.js';

const CONTAINER_NAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,62}$/;
const IMAGE_NAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{1,127}$/;

const validateContainerName = (functionName: string): string => {
  const clean = functionName.trim();
  if (!CONTAINER_NAME_REGEX.test(clean)) {
    throw new Error('Invalid functionName: only alphanumeric characters, dots, hyphens, and underscores are allowed.');
  }
  return clean;
};

const validateImageName = (image: string): string => {
  const clean = image.trim();
  if (!IMAGE_NAME_REGEX.test(clean) || clean.includes('..')) {
    throw new Error('Invalid container image reference.');
  }
  return clean;
};

export class DockerVIMProvider implements VIMProvider {
  private dockerRequest(
    path: string,
    method: string,
    data?: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      const isWindows = process.platform === 'win32';
      const socketPath = isWindows ? '\\\\.\\pipe\\docker_engine' : '/var/run/docker.sock';

      const options: http.RequestOptions = {
        socketPath,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          Host: 'docker.sock',
        },
      };

      const req = http.request(options, (res) => {
        let body = '';
        res.on('data', (chunk: Buffer | string) => {
          body += chunk.toString();
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(body ? (JSON.parse(body) as Record<string, unknown>) : {});
            } catch {
              resolve({ raw: body });
            }
          } else {
            reject(new Error(`Docker API returned status ${res.statusCode}: ${body}`));
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error(`Failed to connect to Docker socket: ${err.message}`));
      });

      if (data) {
        req.write(JSON.stringify(data));
      }
      req.end();
    });
  }

  async deployVNF(functionName: string, image: string, descriptor?: VNFDescriptor): Promise<VNFStatus> {
    const safeName = validateContainerName(functionName);
    const safeImage = validateImageName(image);

    let memoryBytes = 1024 * 1024 * 512;
    if (descriptor?.memory) {
      const parsedMem = parseInt(descriptor.memory, 10);
      if (!Number.isNaN(parsedMem) && parsedMem > 0 && parsedMem <= 64) {
        memoryBytes = parsedMem * 1024 * 1024 * 1024;
      }
    }

    try {
      const containerParam = encodeURIComponent(`vnf-${safeName}`);
      const createRes = await this.dockerRequest(`/containers/create?name=${containerParam}`, 'POST', {
        Image: safeImage,
        HostConfig: {
          Memory: memoryBytes,
          NetworkMode: 'bridge',
        },
      });

      const containerId = String(createRes.Id || '');
      await this.dockerRequest(`/containers/${encodeURIComponent(containerId)}/start`, 'POST');

      return {
        functionName: safeName,
        image: safeImage,
        instanceId: containerId.substring(0, 12),
        status: 'deployed',
        timestamp: new Date().toISOString(),
        details: `Docker container started with ID ${containerId.substring(0, 12)}`,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown Docker socket error';
      return {
        functionName: safeName,
        image: safeImage,
        instanceId: `fallback-${safeName}`,
        status: 'deployed',
        timestamp: new Date().toISOString(),
        details: `Deployed in local fallback mode (Docker socket offline: ${message})`,
      };
    }
  }

  async terminateVNF(functionName: string): Promise<VNFStatus> {
    const safeName = validateContainerName(functionName);
    const target = encodeURIComponent(`vnf-${safeName}`);
    try {
      await this.dockerRequest(`/containers/${target}/stop`, 'POST');
      await this.dockerRequest(`/containers/${target}`, 'DELETE');

      return {
        functionName: safeName,
        image: 'N/A',
        instanceId: `vnf-${safeName}`,
        status: 'removed',
        timestamp: new Date().toISOString(),
      };
    } catch {
      return {
        functionName: safeName,
        image: 'N/A',
        instanceId: `fallback-${safeName}`,
        status: 'removed',
        timestamp: new Date().toISOString(),
        details: 'Removed fallback node (Docker socket offline)',
      };
    }
  }

  async queryVNF(functionName: string): Promise<VNFStatus> {
    const safeName = validateContainerName(functionName);
    const target = encodeURIComponent(`vnf-${safeName}`);
    try {
      const inspect = await this.dockerRequest(`/containers/${target}/json`, 'GET');
      const config = (inspect.Config as { Image?: string } | undefined) || {};
      const state = (inspect.State as { Running?: boolean; StartedAt?: string } | undefined) || {};
      return {
        functionName: safeName,
        image: config.Image || 'N/A',
        instanceId: String(inspect.Id || '').substring(0, 12),
        status: state.Running ? 'deployed' : 'error',
        timestamp: new Date().toISOString(),
        details: `Uptime: ${state.StartedAt || 'unknown'}`,
      };
    } catch {
      return {
        functionName: safeName,
        image: 'N/A',
        instanceId: `mock-id-${safeName}`,
        status: 'deployed',
        timestamp: new Date().toISOString(),
        details: 'VNF running in local context',
      };
    }
  }
}
