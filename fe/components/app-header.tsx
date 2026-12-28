'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { readableError, shortAddress } from '@/lib/format';
import { APP_HOME, SITE_NAME } from '@/lib/site';
import { useWallet } from '@/lib/wallet';

import { Icon } from './icon';
import { ThemeToggle } from './theme-toggle';

function WalletButton() {
  const { address, connect, disconnect } = useWallet();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await work();
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {address ? (
        <button type="button" className="button outline small" popoverTarget="wallet-menu">
          <Icon name="wallet" />
          {shortAddress(address)}
        </button>
      ) : (
        <button type="button" className="button outline small" disabled={busy} onClick={() => run(connect)}>
          <Icon name={busy ? 'spinner' : 'wallet'} />
          <span>
            Connect<span className="wide-only"> wallet</span>
          </span>
        </button>
      )}
      <div id="wallet-menu" popover="auto" className="menu">
        <p>Connected on testnet</p>
        <code>{address}</code>
        <button
          type="button"
          className="button outline small"
          popoverTarget="wallet-menu"
          popoverTargetAction="hide"
          onClick={() => run(disconnect)}
        >
          Disconnect
        </button>
      </div>
      {error && (
        <p role="alert" className="toast">
          <Icon name="warning" />
          {error}
        </p>
      )}
    </>
  );
}

export function AppHeader() {
  const creating = usePathname() === '/new';
  return (
    <header className="wrap top">
      <Link href={APP_HOME} className="wordmark">
        {SITE_NAME}
      </Link>
      <nav className="segments" data-second={creating || undefined} aria-label="Main">
        <Link href={APP_HOME} aria-current={creating ? undefined : 'page'}>
          Licences
        </Link>
        <Link href="/new" aria-current={creating ? 'page' : undefined}>
          New licence
        </Link>
      </nav>
      <div className="top-end">
        <ThemeToggle />
        <WalletButton />
      </div>
    </header>
  );
}
