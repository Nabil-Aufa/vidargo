import { Client } from './bindings.ts';

export const NETWORK = {
  name: 'testnet',
  passphrase: 'Test SDF Network ; September 2015',
  rpcUrl: 'https://soroban-testnet.stellar.org',
  explorer: 'https://stellar.expert/explorer/testnet',
} as const;

/** Recorded in docs/deployments.md. The variable points at another deployment. */
export const CONTRACT_ID =
  process.env.NEXT_PUBLIC_CONTRACT_ID || 'CB3NIGFAUMMJZGCQTLUA55JYP4O4M2O5NVSB3SCQGBXRLH6OVSF6SZZ3';
export const WASM_HASH = '7a1392db54b574c3e24cc16ea58bd3226510593dac58b9442e47641c20942fe3';

export interface Signer {
  publicKey: string;
  signTransaction: NonNullable<ConstructorParameters<typeof Client>[0]['signTransaction']>;
}

/** Without a signer the client can only read. */
export function contractClient(signer?: Signer, contractId: string = CONTRACT_ID): Client {
  return new Client({
    contractId,
    networkPassphrase: NETWORK.passphrase,
    rpcUrl: NETWORK.rpcUrl,
    ...signer,
  });
}
