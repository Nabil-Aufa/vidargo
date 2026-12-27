import { Client } from './bindings.ts';

export const NETWORK = {
  name: 'testnet',
  passphrase: 'Test SDF Network ; September 2015',
  rpcUrl: 'https://soroban-testnet.stellar.org',
  explorer: 'https://stellar.expert/explorer/testnet',
} as const;

/** Recorded in docs/deployments.md. */
export const CONTRACT_ID = 'CDEFLOS6F7EHAJDLNES4LGRIEHMOD5P3HL2FVVFYJI4Y4HG3DMNYXVMH';

export interface Signer {
  publicKey: string;
  signTransaction: NonNullable<ConstructorParameters<typeof Client>[0]['signTransaction']>;
}

/** Without a signer the client can only read. */
export function contractClient(signer?: Signer): Client {
  return new Client({
    contractId: CONTRACT_ID,
    networkPassphrase: NETWORK.passphrase,
    rpcUrl: NETWORK.rpcUrl,
    ...signer,
  });
}
