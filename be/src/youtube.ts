/**
 * What YouTube says about a video, read from the player endpoint. It answers
 * 200 for live, private and removed videos, which matters because an attestor
 * refuses to sign anything but a 2xx response.
 */

export type VideoState = 'live' | 'removed' | 'private';

export const PLAYER_URL = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function playerBody(videoId: string): string {
  if (!VIDEO_ID.test(videoId)) throw new Error(`Not a YouTube video id: ${videoId}`);
  return (
    `{"videoId":"${videoId}","context":{"client":` +
    '{"clientName":"WEB","clientVersion":"2.20261201.00.00","hl":"en"}}}'
  );
}

/**
 * Text that must appear in the response for each state.
 * - `live` ignores the playback status: this client gets UNPLAYABLE even for
 *   public videos, but `videoDetails` is only sent for videos that exist.
 * - `private` includes the reason, because LOGIN_REQUIRED alone is also what
 *   YouTube sends for age checks and suspected bots.
 */
export const MARKERS: Record<VideoState, string> = {
  live: '"videoDetails":{"videoId":"',
  removed: '"playabilityStatus":{"status":"ERROR"',
  private: '"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"Private video"',
};

/** Returns null when the response matches no state, or more than one. */
export function classify(response: string): VideoState | null {
  const states = (Object.keys(MARKERS) as VideoState[]).filter((state) =>
    response.includes(MARKERS[state]),
  );
  return states.length === 1 ? states[0]! : null;
}

export async function readVideoState(videoId: string): Promise<VideoState | null> {
  const response = await fetch(PLAYER_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: playerBody(videoId),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`YouTube answered ${response.status}`);
  return classify(await response.text());
}
