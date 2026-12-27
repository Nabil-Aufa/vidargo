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

export interface Template {
  before_id: string;
  after_id: string;
}

/** Hex-encoded halves of the signed request, ready for the contract config. */
export function template(state: VideoState): Template {
  const id = 'AAAAAAAAAAA';
  const [before, after] = signedRequest(id, state).split(id);
  if (before === undefined || after === undefined) throw new Error('Video id missing from request');
  const hex = (text: string) => Buffer.from(text).toString('hex');
  return { before_id: hex(before), after_id: hex(after) };
}
