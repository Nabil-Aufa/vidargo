'use client';

import Link from 'next/link';
import { useState } from 'react';

import { readableError, shortAddress } from '@/lib/format';
import { SITE_NAME } from '@/lib/site';
import { useWallet } from '@/lib/wallet';

export function Header() {
  const { address, connect, disconnect } = useWallet();
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setError(null);
    try {
      await (address ? disconnect() : connect());
    } catch (cause) {
      setError(readableError(cause));
    }
  }

  return (
    <header className="top">
      <Link href="/" className="wordmark">
        {SITE_NAME}
      </Link>
      <nav>
        <Link href="/#licences">Licences</Link>
        <Link href="/new">New licence</Link>
      </nav>
      <button type="button" className="quiet" onClick={toggle} title={address ?? undefined}>
        {address ? `${shortAddress(address)} · Disconnect` : 'Connect wallet'}
      </button>
      {error && <p role="alert">{error}</p>}
    </header>
  );
}
