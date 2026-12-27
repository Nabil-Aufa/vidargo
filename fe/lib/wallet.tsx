'use client';

import { contractClient, NETWORK } from 'be/contract/network';
import type { Client } from 'be/contract/bindings';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

interface Wallet {
  address: string | null;
  connect(): Promise<string | null>;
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

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);

  // The kit remembers the last wallet; pick it up again after a reload.
  useEffect(() => {
    let active = true;
    loadKit()
      .then((kit) => kit.getAddress())
      .then(({ address: known }) => active && setAddress(known))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const connect = useCallback(async () => {
    const kit = await loadKit();
    const { address: chosen } = await kit.authModal();
    setAddress(chosen);
    return chosen;
  }, []);

  const disconnect = useCallback(async () => {
    await (await loadKit()).disconnect();
    setAddress(null);
  }, []);

  const client = useMemo(
    () =>
      address
        ? contractClient({
            publicKey: address,
            signTransaction: async (xdr) =>
              (await loadKit()).signTransaction(xdr, {
                networkPassphrase: NETWORK.passphrase,
                address,
              }),
          })
        : null,
    [address],
  );

  const value = useMemo(
    () => ({ address, connect, disconnect, client }),
    [address, connect, disconnect, client],
  );
  return <WalletContext value={value}>{children}</WalletContext>;
}

export function useWallet(): Wallet {
  const wallet = use(WalletContext);
  if (!wallet) throw new Error('useWallet needs a WalletProvider');
  return wallet;
}
