import { ReclaimClient } from '@reclaimprotocol/zk-fetch';

import { MARKERS, PLAYER_URL, playerBody, type VideoState } from './youtube.ts';

/**
 * Asks a Reclaim attestor to sign that YouTube reports `videoId` as `state`.
 * Every call spends one zkFetch from the organization's monthly quota, so
 * callers read the state for free first and only prove a change.
 */
export async function proveVideoState(orgToken: string, videoId: string, state: VideoState) {
  const client = new ReclaimClient({ orgToken, retries: 1 });
  const proof = await client.zkFetch(
    PLAYER_URL,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: playerBody(videoId),
      useTee: false,
    },
    { responseMatches: [{ type: 'contains', value: MARKERS[state] }] },
  );
  if (!proof) throw new Error('Reclaim returned no proof');
  return proof;
}
