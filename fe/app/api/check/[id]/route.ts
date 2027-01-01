import { checkLicence, ProofFailed } from 'be/check';
import { readServiceKeys, senderClient } from 'be/keys';

export const maxDuration = 60;

const COOL_DOWN_MS = 20_000;
/** Best effort: each server instance keeps its own clock. */
const lastCheck = new Map<string, number>();

/**
 * Checks one licence now instead of waiting for the watcher. Open to anyone,
 * because it can only do what the contract would accept from anyone. It splits
 * the money only when asked to with `?split`.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) return Response.json({ error: 'No such licence.' }, { status: 404 });

  let keys;
  try {
    keys = readServiceKeys();
  } catch {
    const error = 'This server has no proof keys. See “How to run” in the README.';
    return Response.json({ error }, { status: 503 });
  }

  const now = Date.now();
  if (now - (lastCheck.get(id) ?? 0) < COOL_DOWN_MS) {
    return Response.json({ error: 'Just checked. Try again in a few seconds.' }, { status: 429 });
  }
  lastCheck.set(id, now);

  try {
    const maySettle = new URL(request.url).searchParams.has('split');
    const result = await checkLicence(Number(id), senderClient(keys), keys, maySettle);
    if (!result) return Response.json({ error: 'No such licence.' }, { status: 404 });
    return Response.json(result);
  } catch (cause) {
    console.error(`check ${id}`, cause instanceof Error ? cause.message : cause);
    if (cause instanceof ProofFailed) {
      const error = `The video is ${cause.video === 'live' ? 'up' : 'gone'}, but the proof did not go through. Try again later.`;
      return Response.json({ error, video: cause.video }, { status: 502 });
    }
    return Response.json({ error: 'The check did not go through. Try again.' }, { status: 502 });
  }
}
