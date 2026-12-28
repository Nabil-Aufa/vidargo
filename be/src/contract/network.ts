import { Client } from './bindings.ts';
import { CONTRACT_ID, NETWORK } from './deployment.ts';

export * from './deployment.ts';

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
