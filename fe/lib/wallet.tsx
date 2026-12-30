'use client';

import type { Client } from 'be/contract/bindings';
import { NETWORK } from 'be/contract/deployment';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

interface Wallet {
  address: string | null;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  /** A client that signs with the connected wallet, or null. */
  client: Client | null;
}

const WalletContext = createContext<Wallet | null>(null);

/** Loaded on demand: the kit touches `window` and is large. */
const loadKit = (() => {
  let kit: Promise<typeof import('@creit.tech/stellar-wallets-kit').StellarWalletsKit> | null = null;
  return () =>
    (kit ??= (async () => {
      const [{ StellarWalletsKit, Networks }, varial, xbull, albedo, lobstr] = await Promise.all([
        import('@creit.tech/stellar-wallets-kit'),
        import('@creit.tech/stellar-wallets-kit/modules/varial'),
        import('@creit.tech/stellar-wallets-kit/modules/xbull'),
        import('@creit.tech/stellar-wallets-kit/modules/albedo'),
        import('@creit.tech/stellar-wallets-kit/modules/lobstr'),
      ]);
      StellarWalletsKit.init({
        network: Networks.TESTNET,
        modules: [
          new varial.VarialModule(),
          new xbull.xBullModule(),
          new albedo.AlbedoModule(),
          new lobstr.LobstrModule(),
        ],
      });
      return StellarWalletsKit;
    })());
})();

/** Set while a wallet is connected, so other visitors never download the kit. */
const REMEMBER = 'wallet-connected';

/** A client that signs with this address. Loads the Stellar SDK. */
async function signingClient(address: string): Promise<Client> {
  const { contractClient } = await import('be/contract/network');
  return contractClient({
    publicKey: address,
    signTransaction: async (xdr) =>
      (await loadKit()).signTransaction(xdr, { networkPassphrase: NETWORK.passphrase, address }),
  });
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<{ address: string; client: Client } | null>(null);

  // The kit remembers the last wallet; pick it up again after a reload.
  useEffect(() => {
    if (!localStorage.getItem(REMEMBER)) return;
    let active = true;
    loadKit()
      .then((kit) => kit.getAddress())
      .then(async ({ address }) => ({ address, client: await signingClient(address) }))
      .then((known) => active && setWallet(known))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Every button that connects shares one dialog.
  const connecting = useRef<Promise<void> | null>(null);
  const connect = useCallback(
    () =>
      (connecting.current ??= (async () => {
        const kit = await loadKit();
        const { address } = await kit.authModal();
        setWallet({ address, client: await signingClient(address) });
        localStorage.setItem(REMEMBER, '1');
      })().finally(() => {
        connecting.current = null;
      })),
    [],
  );

  const disconnect = useCallback(async () => {
    localStorage.removeItem(REMEMBER);
    await (await loadKit()).disconnect();
    setWallet(null);
  }, []);

  const value = useMemo(
    () => ({ address: wallet?.address ?? null, client: wallet?.client ?? null, connect, disconnect }),
    [wallet, connect, disconnect],
  );
  return <WalletContext value={value}>{children}</WalletContext>;
}

export function useWallet(): Wallet {
  const wallet = use(WalletContext);
  if (!wallet) throw new Error('useWallet needs a WalletProvider');
  return wallet;
}
