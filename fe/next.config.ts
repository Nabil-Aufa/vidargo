import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { NextConfig } from 'next';

// Locally the proof keys live in one place, be/.env. Hosted builds set them as
// environment variables instead.
const env = join(import.meta.dirname, '../be/.env');
if (existsSync(env)) process.loadEnvFile(env);

// With its own address the app moves there; without one it stays under /app.
const appOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN;
const onAppHost = appOrigin
  ? [{ type: 'host' as const, value: new URL(appOrigin).hostname.replaceAll('.', '\\.') }]
  : null;

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The `be` package is plain TypeScript in this workspace.
  transpilePackages: ['be'],
  serverExternalPackages: ['@reclaimprotocol/zk-fetch'],
  async rewrites() {
    return {
      beforeFiles: onAppHost ? [{ source: '/', has: onAppHost, destination: '/app' }] : [],
      afterFiles: [],
      fallback: [],
    };
  },
  // Links shared before the split keep working.
  async redirects() {
    if (!onAppHost) return [];
    return ['/new', '/licence/:id'].map((source) => ({
      source,
      missing: onAppHost,
      destination: `${appOrigin}${source}`,
      permanent: false,
    }));
  },
};

export default config;
