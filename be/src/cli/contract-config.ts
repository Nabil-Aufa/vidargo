/** Prints the contract's constructor config. Usage: <usdc contract> <treasury>. */
import { template } from '../claim.ts';

/** Signing address served at https://attestor.reclaimprotocol.org/address. */
const ATTESTOR = '244897572368eadf65bfbc5aec98d8e5443a9072';
const PLATFORM_FEE_BPS = 100;

const [token, treasury] = process.argv.slice(2);
if (!token || !treasury) throw new Error('Usage: contract-config <usdc contract> <treasury>');

console.log(
  JSON.stringify({
    token,
    treasury,
    fee_bps: PLATFORM_FEE_BPS,
    proof_rules: { attestor: ATTESTOR, live: template('live'), gone: template('gone') },
  }),
);
