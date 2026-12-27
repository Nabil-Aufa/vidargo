import { Buffer } from 'buffer';

import type { Claim } from './contract/bindings.ts';

/** The fields we use from a Reclaim zkFetch proof. */
export interface ReclaimProof {
  claimData: { owner: string; context: string; timestampS: number };
  signatures: string[];
}

/** Converts a Reclaim proof into the contract's `Claim`. */
export function toClaim(proof: ReclaimProof): Claim {
  const signature = Buffer.from((proof.signatures[0] ?? '').replace(/^0x/, ''), 'hex');
  if (signature.length !== 65) throw new Error('Expected one 65-byte attestor signature');
  return {
    owner: Buffer.from(proof.claimData.owner.toLowerCase()),
    context: Buffer.from(proof.claimData.context),
    timestamp: BigInt(proof.claimData.timestampS),
    signature: signature.subarray(0, 64),
    recovery_id: signature[64]! - 27,
  };
}
