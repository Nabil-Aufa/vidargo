import { keyHeader, MARKERS, videoUrl, type VideoState } from './youtube.ts';

export interface ProverKeys {
  reclaimOrgSecret: string;
  youtubeApiKey: string;
}

/**
 * Asks a Reclaim attestor to sign that YouTube reports `videoId` as `state`.
 * Every call spends one zkFetch from the organization's monthly quota, so
 * callers read the state directly first and only prove a change.
 */
export async function proveVideoState(keys: ProverKeys, videoId: string, state: VideoState) {
  // Loaded only when a proof is due: it is large, and most checks need none.
  const { ReclaimClient } = await import('@reclaimprotocol/zk-fetch');
  const client = new ReclaimClient({ orgToken: keys.reclaimOrgSecret, retries: 1 });
  const proof = await client.zkFetch(
    videoUrl(videoId),
    { method: 'GET', useTee: false },
    {
      headers: keyHeader(keys.youtubeApiKey),
      responseMatches: [{ type: 'contains', value: MARKERS[state] }],
    },
  );
  if (!proof) throw new Error('Reclaim returned no proof');
  return proof;
}
