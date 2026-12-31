'use client';

import { NETWORK } from 'be/contract/deployment';
import { usePathname } from 'next/navigation';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { readableError } from '@/lib/format';
import { useWallet } from '@/lib/wallet';

import { Icon } from './icon';

export interface Notice {
  tone: 'ok' | 'error' | 'info' | 'busy';
  text: string;
  txHash?: string | null;
}

const ICONS = { ok: 'check-circle', error: 'warning', info: 'play', busy: 'spinner' } as const;

/** Long enough to read, longer when there is a link to follow. */
const staysFor = ({ tone, txHash }: Notice) => (tone === 'error' || txHash ? 8000 : tone === 'info' ? 5000 : 3500);

const ToastContext = createContext<((notice: Notice) => void) | null>(null);

/** One message at a time, floating over the page so nothing moves to make room. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { address } = useWallet();
  const path = usePathname();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const hold = useCallback(() => clearTimeout(timer.current), []);
  const closeAfter = useCallback(
    (ms: number) => {
      hold();
      timer.current = setTimeout(() => setOpen(false), ms);
    },
    [hold],
  );
  const show = useCallback(
    (next: Notice) => {
      setNotice(next);
      setOpen(true);
      if (next.tone === 'busy') hold();
      else closeAfter(staysFor(next));
    },
    [hold, closeAfter],
  );

  // A message belongs to the account and the page it was about.
  useEffect(
    () => () => {
      hold();
      setOpen(false);
    },
    [address, path, hold],
  );

  return (
    <ToastContext value={show}>
      {children}
      <div
        className="toast"
        role="status"
        data-open={open || undefined}
        data-tone={notice?.tone}
        onPointerEnter={hold}
        onPointerLeave={() => open && notice && notice.tone !== 'busy' && closeAfter(2000)}
      >
        {notice && (
          <>
            <Icon name={ICONS[notice.tone]} size={24} />
            <span>
              {notice.text}{' '}
              {notice.txHash && <a href={`${NETWORK.explorer}/tx/${notice.txHash}`}>See the transaction</a>}
            </span>
          </>
        )}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const show = use(ToastContext);
  if (!show) throw new Error('useToast needs a ToastProvider');
  return show;
}

/**
 * Runs one piece of work at a time: more clicks while it runs do nothing.
 * Its outcome is dropped if the account changes or the page closes meanwhile.
 */
export function useTask() {
  const { address } = useWallet();
  const show = useToast();
  const [busy, setBusy] = useState(false);
  const running = useRef<symbol | null>(null);

  useEffect(
    () => () => {
      running.current = null;
      setBusy(false);
    },
    [address],
  );

  async function run(work: () => Promise<Notice | void>, after?: () => Promise<void>) {
    if (running.current) return;
    const me = Symbol();
    running.current = me;
    setBusy(true);
    try {
      const notice = await work();
      if (notice && running.current === me) show(notice);
      await after?.();
    } catch (cause) {
      if (running.current === me) show({ tone: 'error', text: readableError(cause) });
    } finally {
      if (running.current === me) {
        running.current = null;
        setBusy(false);
      }
    }
  }

  return { busy, run };
}
