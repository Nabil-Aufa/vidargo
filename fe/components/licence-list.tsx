'use client';

import { readMeter } from 'be/meter';
import Link from 'next/link';

import { usdc } from '@/lib/format';
import { useLicences, useNow } from '@/lib/hooks';
import { stageOf } from '@/lib/stage';

export function LicenceList() {
  const { state, refresh } = useLicences();
  const now = useNow();

  if (state.status === 'loading' || now === null) return <p>Reading the contract on testnet…</p>;
  if (state.status === 'error') {
    return (
      <p role="alert">
        Could not read testnet: {state.message}{' '}
        <button type="button" className="quiet" onClick={refresh}>
          Try again
        </button>
      </p>
    );
  }
  if (state.data.length === 0) {
    return (
      <p>
        No licences on this contract yet. <Link href="/new">Create the first one.</Link>
      </p>
    );
  }
  return (
    <ul className="licences">
      {state.data.map((record) => {
        const stage = stageOf(record, now);
        const meter = readMeter(record.licence, now);
        return (
          <li key={record.id}>
            <Link href={`/licence/${record.id}`} data-lamp={stage.lamp}>
              <span className="tag">{stage.label}</span>
              <strong>{record.licence.terms.title}</strong>
              <span>
                {usdc(record.licence.terms.fee)} USDC fee, {usdc(meter.overtime)} overtime
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
