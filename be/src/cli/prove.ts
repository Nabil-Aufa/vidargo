/** Usage: pnpm prove <youtube video id>. Proves the video's current state. */
import { mkdir, writeFile } from 'node:fs/promises';

import { proveVideoState } from '../prover.ts';
import { readVideoState } from '../youtube.ts';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is empty. See .env.example.`);
  return value;
}

const videoId = process.argv[2];
if (!videoId) throw new Error('Usage: pnpm prove <youtube video id>');
const keys = {
  reclaimOrgSecret: required('RECLAIM_ORG_SECRET'),
  youtubeApiKey: required('YOUTUBE_API_KEY'),
};

const state = await readVideoState(keys.youtubeApiKey, videoId);
if (!state) throw new Error('YouTube gave an unexpected answer. No Reclaim quota used.');
console.log(`YouTube reports ${videoId} as ${state}. Requesting a proof (uses 1 zkFetch).`);

const proof = await proveVideoState(keys, videoId, state);
await mkdir('.proofs', { recursive: true });
const file = `.proofs/${videoId}-${state}.json`;
await writeFile(file, JSON.stringify(proof, null, 2));
console.log(`Saved ${file}`);
process.exit(0);
