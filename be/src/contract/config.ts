import { Buffer } from 'buffer';

import { template } from '../claim.ts';
import type { Config } from './bindings.ts';

/** Signing address served at https://attestor.reclaimprotocol.org/address. */
const ATTESTOR = '244897572368eadf65bfbc5aec98d8e5443a9072';
const PLATFORM_FEE_BPS = 100;

export function contractConfig(token: string, treasury: string): Config {
  return {
    token,
    treasury,
    fee_bps: PLATFORM_FEE_BPS,
    proof_rules: {
      attestor: Buffer.from(ATTESTOR, 'hex'),
      live: template('live'),
      gone: template('gone'),
    },
  };
}
