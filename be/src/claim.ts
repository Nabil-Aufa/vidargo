import { Buffer } from 'buffer';

import type { Template } from './contract/bindings.ts';
import { MARKERS, videoUrl, type VideoState } from './youtube.ts';

/**
 * The request text a Reclaim attestor signs, exactly as it serializes it.
 * The contract stores this split around the video id and rebuilds it itself.
 */
export function signedRequest(videoId: string, state: VideoState): string {
  return JSON.stringify({
    body: '',
    method: 'GET',
    responseMatches: [{ type: 'contains', value: MARKERS[state] }],
    responseRedactions: [],
    url: videoUrl(videoId),
  });
}

/** The signed request, split around the video id. */
export function template(state: VideoState): Template {
  const id = 'AAAAAAAAAAA';
  const [before, after] = signedRequest(id, state).split(id);
  if (before === undefined || after === undefined) throw new Error('Video id missing from request');
  return { before_id: Buffer.from(before), after_id: Buffer.from(after) };
}
