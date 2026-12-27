import { VideoState, type Client } from './contract/bindings.ts';
import { decide, needsVideoCheck, type Action } from './decide.ts';
import { readLicence } from './licences.ts';
import { proveVideoState, type ProverKeys } from './prover.ts';
import { toClaim } from './reclaim-claim.ts';
import { readVideoState, type VideoState as Seen } from './youtube.ts';

export interface CheckResult {
  id: number;
  video: Seen | null;
  action: Action | null;
  txHash: string | null;
}

interface Sendable {
  signAndSend(): Promise<{
    result: { isErr(): boolean; unwrapErr(): { message: string } };
    sendTransactionResponse?: { hash: string };
  }>;
}

async function send(transaction: Sendable): Promise<string | null> {
  const sent = await transaction.signAndSend();
  if (sent.result.isErr()) throw new Error(sent.result.unwrapErr().message);
  return sent.sendTransactionResponse?.hash ?? null;
}

/**
 * Looks at one licence and carries out the step it is due, if any. The
 * client's account only pays the network fee: the contract trusts the
 * attestor's signature and its own clock, never this service.
 */
export async function checkLicence(
  id: number,
  client: Client,
  keys: ProverKeys,
): Promise<CheckResult | null> {
  const record = await readLicence(id, client);
  if (!record) return null;

  const { video_id: videoId } = record.licence;
  const video = needsVideoCheck(record) ? await readVideoState(keys.youtubeApiKey, videoId) : null;
  const action = decide(record, video, Math.floor(Date.now() / 1000));

  let txHash: string | null = null;
  if (action === 'settle') {
    txHash = await send(await client.settle({ id }));
  } else if (action) {
    const seen: Seen = action === 'prove-gone' ? 'gone' : 'live';
    const claim = toClaim(await proveVideoState(keys, videoId, seen));
    const state = seen === 'gone' ? VideoState.Gone : VideoState.Live;
    txHash = await send(await client.submit_proof({ id, state, claim }));
  }
  return { id, video, action, txHash };
}
