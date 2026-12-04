import { execFile } from 'child_process';

const IP_CIDR_REGEX =
  /^(([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])\.){3}([0-9]|[1-9][0-9]|1[0-9]{2}|2[0-4][0-9]|25[0-5])(\/([0-9]|[1-2][0-9]|3[0-2]))?$/;

export const routeTraffic = (
  source: string,
  destination: string,
): Promise<{ message: string; output?: string; timestamp: string }> => {
  return new Promise((resolve, reject) => {
    if (!IP_CIDR_REGEX.test(source) || !IP_CIDR_REGEX.test(destination)) {
      reject(new Error('Invalid IP or CIDR configuration. Input rejected for security.'));
      return;
    }

    if (process.env.MOCK_DATA === 'true') {
      resolve({
        message: `Traffic routed from ${source} to ${destination} via simulated switch fabric.`,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    execFile(
      'iptables',
      ['-A', 'FORWARD', '-s', source, '-d', destination, '-j', 'ACCEPT'],
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`System network interface failed: ${stderr || error.message}`));
          return;
        }
        resolve({
          message: 'Host iptables rule appended successfully.',
          output: stdout,
          timestamp: new Date().toISOString(),
        });
      },
    );
  });
};

export const clearTrafficRules = (): Promise<{ message: string; output?: string; timestamp: string }> => {
  return new Promise((resolve, reject) => {
    if (process.env.MOCK_DATA === 'true') {
      resolve({
        message: 'All simulated SDN rules flushed.',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    execFile('iptables', ['-F', 'FORWARD'], (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`System network interface failed: ${stderr || error.message}`));
        return;
      }
      resolve({
        message: 'Host iptables FORWARD rules cleared.',
        output: stdout,
        timestamp: new Date().toISOString(),
      });
    });
  });
};
