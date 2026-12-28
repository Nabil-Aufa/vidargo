'use client';

import type { LicenceRecord } from 'be/licences';
import { useCallback, useEffect, useState } from 'react';

import { readableError } from './format';

/** Brings the Stellar SDK, so it loads after the page is on screen. */
const chain = () => import('be/licences');

/** Unix seconds, ticking once a second. Null until mounted. */
export function useNow(): bigint | null {
  const [now, setNow] = useState<bigint | null>(null);
  useEffect(() => {
    const tick = () => setNow(BigInt(Math.floor(Date.now() / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

/** Testnet drops a request now and then, so one failure is not an answer yet. */
async function readTwice<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return read();
  }
}

function usePolled<T>(read: () => Promise<T>, everyMs: number) {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading' });
  const refresh = useCallback(async () => {
    try {
      setState({ status: 'ready', data: await readTwice(read) });
    } catch (error) {
      // Keep showing the last good read if a later one fails.
      setState((previous) =>
        previous.status === 'ready' ? previous : { status: 'error', message: readableError(error) },
      );
    }
  }, [read]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => document.hidden || void refresh(), everyMs);
    return () => clearInterval(timer);
  }, [refresh, everyMs]);
  return { state, refresh };
}

export function useLicence(id: number) {
  const read = useCallback(async (): Promise<LicenceRecord | null> => (await chain()).readLicence(id), [id]);
  return usePolled(read, 10_000);
}

/** How many licences the lists look back. */
export const RECENT = 24;
const readRecent = async () => (await chain()).readLicences(RECENT);
export function useLicences() {
  return usePolled(readRecent, 20_000);
}

let feeBps: Promise<number> | null = null;

/** The platform's cut as the contract states it. Null until it is known. */
export function useFeeBps(): number | null {
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    feeBps ??= chain().then((module) => module.readFeeBps());
    feeBps.then(setValue, () => {
      feeBps = null;
    });
  }, []);
  return value;
}
