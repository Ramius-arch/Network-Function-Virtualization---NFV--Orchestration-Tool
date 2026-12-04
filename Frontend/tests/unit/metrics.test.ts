import { describe, it, expect } from 'vitest';
import {
  computeClusterHealth,
  formatThroughput,
  parseMemoryToPercent,
  parseThroughputToMbps,
} from '../../src/utils/metrics';

describe('Telemetry metrics normalization', () => {
  it('converts Gbps and Mbps into consistent numeric Mbps (1.2 Gbps > 800 Mbps)', () => {
    const mbps800 = parseThroughputToMbps('800Mbps');
    const gbps12 = parseThroughputToMbps('1.2Gbps');

    expect(mbps800).toBe(800);
    expect(gbps12).toBe(1200);
    expect(gbps12).toBeGreaterThan(mbps800);
  });

  it('formats Mbps cleanly to Gbps when >= 1000', () => {
    expect(formatThroughput(840)).toBe('840 Mbps');
    expect(formatThroughput(2400)).toBe('2.40 Gbps');
  });

  it('converts GB and MB memory strings to bounded percentage', () => {
    expect(parseMemoryToPercent('8GB', 16)).toBe(50);
    expect(parseMemoryToPercent('512MB', 2)).toBe(25);
    expect(parseMemoryToPercent('64GB', 16)).toBe(100);
  });

  it('reduces cluster health dynamically under faults and DDoS', () => {
    const healthy = computeClusterHealth(10, 0, 0, 'nominal');
    const ddos = computeClusterHealth(10, 0, 0, 'ddos');
    const faulted = computeClusterHealth(10, 3, 1, 'nominal');

    expect(healthy).toBe(100);
    expect(ddos).toBeLessThan(healthy);
    expect(faulted).toBeLessThan(healthy);
  });
});
