import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { NextConfig } from 'next';

// Locally the proof keys live in one place, be/.env. Hosted builds set them as
// environment variables instead.
const env = join(import.meta.dirname, '../be/.env');
if (existsSync(env)) process.loadEnvFile(env);

const config: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The `be` package is plain TypeScript in this workspace.
  transpilePackages: ['be'],
  serverExternalPackages: ['@reclaimprotocol/zk-fetch'],
};

export default config;
