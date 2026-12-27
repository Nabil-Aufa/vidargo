/**
 * Whether a video can be watched, read from the official YouTube Data API.
 * `videos.list` leaves deleted and private videos out of `items` and still
 * answers successfully, which matters because a Reclaim attestor refuses to
 * sign anything but a 2xx response.
 */

export type VideoState = 'live' | 'gone';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** The id comes last so a contract can rebuild the signed request around it. */
export function videoUrl(videoId: string): string {
  if (!VIDEO_ID.test(videoId)) throw new Error(`Not a YouTube video id: ${videoId}`);
  return `https://www.googleapis.com/youtube/v3/videos?part=id&id=${videoId}`;
}

/** The key travels in a header so it never becomes part of a public proof. */
export function keyHeader(apiKey: string): Record<string, string> {
  return { 'x-goog-api-key': apiKey };
}

/** Text that must appear in the response for each state. */
export const MARKERS: Record<VideoState, string> = {
  live: '"totalResults": 1',
  gone: '"totalResults": 0',
};

/** Returns null when the answer matches neither state, or both. */
export function classify(response: string): VideoState | null {
  const live = response.includes(MARKERS.live);
  const gone = response.includes(MARKERS.gone);
  if (live === gone) return null;
  return live ? 'live' : 'gone';
}

export async function readVideoState(apiKey: string, videoId: string): Promise<VideoState | null> {
  const response = await fetch(videoUrl(videoId), {
    headers: keyHeader(apiKey),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`YouTube Data API answered ${response.status}: ${body}`);
  return classify(body);
}
