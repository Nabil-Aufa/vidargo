/** Usage: pnpm prove <youtube video id>. Proves the video's current state. */
import { mkdir, writeFile } from 'node:fs/promises';

import { proveVideoState } from '../prover.ts';
import { readVideoState } from '../youtube.ts';

const videoId = process.argv[2];
const orgToken = process.env.RECLAIM_ORG_SECRET;
if (!videoId) throw new Error('Usage: pnpm prove <youtube video id>');
if (!orgToken) throw new Error('RECLAIM_ORG_SECRET is empty. See .env.example.');

const state = await readVideoState(videoId);
if (!state) throw new Error('YouTube gave an answer that matches no known state. No quota used.');
console.log(`YouTube reports ${videoId} as ${state}. Requesting a proof (uses 1 zkFetch).`);

const proof = await proveVideoState(orgToken, videoId, state);
await mkdir('.proofs', { recursive: true });
const file = `.proofs/${videoId}-${state}.json`;
await writeFile(file, JSON.stringify(proof, null, 2));
console.log(`Saved ${file}`);
process.exit(0);
