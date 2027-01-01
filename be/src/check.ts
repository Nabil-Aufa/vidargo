import { VideoState, type Client } from './contract/bindings.ts';
import { decide, needsVideoCheck, type Action } from './decide.ts';
import { readLicence } from './licences.ts';
import { proveVideoState, type ProverKeys } from './prover.ts';
import { toClaim } from './reclaim-claim.ts';
import { send } from './send.ts';
import { readVideoState, type VideoState as Seen } from './youtube.ts';

export interface CheckResult {
  id: number;
  video: Seen | null;
  action: Action | null;
  txHash: string | null;
}

/** YouTube answered, but the signed proof could not be made or sent. */
export class ProofFailed extends Error {
  readonly video: Seen;

  constructor(video: Seen, cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
    this.video = video;
  }
}

/**
 * Looks at one licence and carries out the step it is due, if any. The
 * client's account only pays the network fee: the contract trusts the
 * attestor's signature and its own clock, never this service. Without
 * `maySettle` it only looks and proves, and never splits the money.
 */
export async function checkLicence(
  id: number,
  client: Client,
  keys: ProverKeys,
  maySettle = true,
): Promise<CheckResult | null> {
  const record = await readLicence(id, client);
  if (!record) return null;

  const { video_id: videoId } = record.licence;
  const video = needsVideoCheck(record) ? await readVideoState(keys.youtubeApiKey, videoId) : null;
  const due = decide(record, video, Math.floor(Date.now() / 1000));
  const action = due === 'settle' && !maySettle ? null : due;

  let txHash: string | null = null;
  if (action === 'settle') {
    ({ txHash } = await send(await client.settle({ id })));
  } else if (action) {
    const seen: Seen = action === 'prove-gone' ? 'gone' : 'live';
    try {
      const claim = toClaim(await proveVideoState(keys, videoId, seen));
      const state = seen === 'gone' ? VideoState.Gone : VideoState.Live;
      ({ txHash } = await send(await client.submit_proof({ id, state, claim })));
    } catch (cause) {
      throw new ProofFailed(seen, cause);
    }
  }
  return { id, video, action, txHash };
}
