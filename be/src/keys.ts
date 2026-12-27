import { Keypair } from '@stellar/stellar-sdk';
import { basicNodeSigner } from '@stellar/stellar-sdk/contract';

import type { Client } from './contract/bindings.ts';
import { contractClient, NETWORK } from './contract/network.ts';
import type { ProverKeys } from './prover.ts';

export interface ServiceKeys extends ProverKeys {
  /** Testnet account that pays the fee for proofs and settlements. */
  senderSecret: string;
}

/** Reads the service keys, or names the first one that is missing. */
export function readServiceKeys(env: NodeJS.ProcessEnv = process.env): ServiceKeys {
  const required = (name: string): string => {
    const value = env[name];
    if (!value) throw new Error(`${name} is empty. See be/.env.example.`);
    return value;
  };
  return {
    reclaimOrgSecret: required('RECLAIM_ORG_SECRET'),
    youtubeApiKey: required('YOUTUBE_API_KEY'),
    senderSecret: required('SENDER_SECRET_KEY'),
  };
}

export function senderClient(keys: ServiceKeys): Client {
  const keypair = Keypair.fromSecret(keys.senderSecret);
  const { signTransaction } = basicNodeSigner(keypair, NETWORK.passphrase);
  return contractClient({ publicKey: keypair.publicKey(), signTransaction });
}
