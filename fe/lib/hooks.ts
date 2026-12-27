'use client';

import { readLicence, readLicences, type LicenceRecord } from 'be/licences';
import { useCallback, useEffect, useState } from 'react';

import { readableError } from './format';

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

function usePolled<T>(read: () => Promise<T>, everyMs: number) {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading' });
  const refresh = useCallback(async () => {
    try {
      setState({ status: 'ready', data: await read() });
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
  const read = useCallback((): Promise<LicenceRecord | null> => readLicence(id), [id]);
  return usePolled(read, 10_000);
}

const readRecent = () => readLicences(24);
export function useLicences() {
  return usePolled(readRecent, 20_000);
}
