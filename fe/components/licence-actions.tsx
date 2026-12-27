'use client';

import { Status } from 'be/contract/bindings';
import type { CheckResult } from 'be/check';
import { NETWORK } from 'be/contract/network';
import { needsVideoCheck, PLATFORM } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { readMeter } from 'be/meter';
import { send, type Sendable } from 'be/send';
import { useState, type FormEvent } from 'react';

import { parseUsdc, readableError, usdc, youtubeId } from '@/lib/format';
import { disputeIsOpen } from '@/lib/stage';
import { useWallet } from '@/lib/wallet';

interface Props {
  record: LicenceRecord;
  now: bigint;
  onDone(): Promise<void>;
}

interface Notice {
  tone: 'ok' | 'error';
  text: string;
  txHash?: string | null;
}

function describeCheck({ action, video }: CheckResult): string {
  switch (action) {
    case 'prove-gone':
      return 'YouTube says the video is gone. The signed proof stopped the meter.';
    case 'prove-live':
      return 'YouTube says the video is up. The signed proof restarted the meter.';
    case 'settle':
      return 'The money has been split.';
    default:
      return video === 'live'
        ? 'YouTube says the video is still up. Nothing to change.'
        : video === 'gone'
          ? 'YouTube says the video is still down. Nothing to change.'
          : 'Nothing is due right now.';
  }
}

export function LicenceActions({ record, now, onDone }: Props) {
  const { address, client, connect } = useWallet();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const { id, licence, balance } = record;
  const { terms, status } = licence;

  const isCreator = address === licence.creator;
  const isBrand = address !== null && address === licence.brand;
  const isMediator = address === terms.mediator;
  const active = status === Status.Active;
  const disputed = disputeIsOpen(record, now);
  const stopped = licence.closed_at != null;
  const reading = readMeter(licence, now);
  const windowOver = balance.settles_at != null && now >= balance.settles_at;
  const usedUp = !stopped && reading.refund === 0n && now >= licence.ends_at;

  async function attempt(work: () => Promise<Notice>) {
    setBusy(true);
    setNotice(null);
    try {
      setNotice(await work());
      await onDone();
    } catch (cause) {
      setNotice({ tone: 'error', text: readableError(cause) });
    } finally {
      setBusy(false);
    }
  }

  function act<T>(text: string, build: () => Promise<Sendable<T>>) {
    return attempt(async () => {
      const { txHash } = await send(await build());
      return { tone: 'ok', text, txHash };
    });
  }

  function check() {
    return attempt(async () => {
      const response = await fetch(`/api/check/${id}`, { method: 'POST' });
      const body: CheckResult & { error?: string } = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'The check did not go through.');
      return { tone: 'ok', text: describeCheck(body), txHash: body.txHash };
    });
  }

  function onSubmit(handle: (form: FormData) => void) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      handle(new FormData(event.currentTarget));
    };
  }

  const fund = onSubmit((form) => {
    const needsVideo = (terms.platforms & PLATFORM.youtube) !== 0;
    const video = needsVideo ? youtubeId(String(form.get('video') ?? '')) : '';
    if (video === null) return setNotice({ tone: 'error', text: 'That is not a YouTube video link.' });
    if (!client || !address) return;
    void act('Money locked. The creator confirms the video next.', () =>
      client.fund({ id, brand: address, video_id: video }),
    );
  });

  const contest = onSubmit((form) => {
    const evidence = String(form.get('evidence') ?? '').trim();
    if (client) void act('Sent to the mediator.', () => client.contest({ id, evidence }));
  });

  const resolve = onSubmit((form) => {
    const penalty = parseUsdc(String(form.get('penalty') || '0'));
    if (penalty === null) return setNotice({ tone: 'error', text: 'Enter the penalty as an amount.' });
    const stillInUse = form.get('ruling') === 'in-use';
    if (client) {
      void act('Ruling recorded.', () => client.resolve({ id, still_in_use: stillInUse, penalty }));
    }
  });

  return (
    <div className="actions">
      {!client && status !== Status.Settled && status !== Status.Cancelled && (
        <button
          type="button"
          onClick={() =>
            connect().catch((cause: unknown) =>
              setNotice({ tone: 'error', text: readableError(cause) }),
            )
          }
        >
          {status === Status.Offered ? 'Connect wallet to accept' : 'Connect wallet to act'}
        </button>
      )}

      {client && status === Status.Offered && !isCreator && !isMediator && (
        <form onSubmit={fund} className="stack">
          {(terms.platforms & PLATFORM.youtube) !== 0 && (
            <label>
              Link to the upload on your YouTube channel
              <input name="video" required placeholder="https://youtu.be/…" />
              <small>Public or unlisted. To close the licence later, delete it or make it private.</small>
            </label>
          )}
          <button disabled={busy}>Accept and lock {usdc(terms.fee + terms.deposit)} USDC</button>
        </form>
      )}

      {client && status === Status.Offered && isCreator && (
        <button
          type="button"
          onClick={() =>
            navigator.clipboard
              .writeText(window.location.href)
              .then(() => setNotice({ tone: 'ok', text: 'Link copied. Send it to the brand.' }))
          }
        >
          Copy link for the brand
        </button>
      )}

      {client && status === Status.Funded && isCreator && (
        <button
          type="button"
          disabled={busy}
          onClick={() => act('Confirmed. The term has started.', () => client.start({ id }))}
        >
          {licence.video_id ? 'This is my video, start the term' : 'Start the term'}
        </button>
      )}

      {client && address && (status === Status.Offered || status === Status.Funded) && (isCreator || isBrand) && (
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={() => act('Cancelled.', () => client.cancel({ id, caller: address }))}
        >
          Cancel licence
        </button>
      )}

      {client && isCreator && reading.withdrawable > 0n && (
        <button
          type="button"
          disabled={busy}
          onClick={() => act('Paid to your wallet.', () => client.withdraw({ id }))}
        >
          Withdraw {usdc(reading.withdrawable)} USDC
        </button>
      )}

      {client && isBrand && active && !stopped && (
        <button
          type="button"
          disabled={busy}
          onClick={() => act('Reported. The meter has stopped.', () => client.report_down({ id }))}
        >
          Report that it is down everywhere
        </button>
      )}

      {active && !disputed && (windowOver || usedUp) && client && (
        <button
          type="button"
          disabled={busy}
          onClick={() => act('The money has been split.', () => client.settle({ id }))}
        >
          Split the money
        </button>
      )}

      {needsVideoCheck(record) && (
        <button type="button" className="quiet" disabled={busy} onClick={check}>
          Check YouTube now
        </button>
      )}

      {client && isCreator && active && !disputed && !licence.closing_contested && !windowOver && (
        <details>
          <summary>{stopped ? 'Contest this closing' : 'Report use outside the licence'}</summary>
          <form onSubmit={contest} className="stack">
            <label>
              Link to where the video is running
              <input name="evidence" required maxLength={300} placeholder="https://…" />
            </label>
            <button disabled={busy}>Ask the mediator</button>
          </form>
        </details>
      )}

      {client && isMediator && disputed && (
        <form onSubmit={resolve} className="stack">
          <fieldset>
            <legend>Your ruling</legend>
            <label className="check">
              <input type="radio" name="ruling" value="in-use" required />
              Still in use: the meter runs as if it never stopped
            </label>
            <label className="check">
              <input type="radio" name="ruling" value="down" />
              Not in use: any closing stands
            </label>
          </fieldset>
          <label>
            Penalty in USDC, up to {usdc(reading.refund)}
            <input name="penalty" inputMode="decimal" placeholder="0" />
          </label>
          <button disabled={busy}>Record ruling</button>
        </form>
      )}

      <p aria-live="polite" className="notice" data-tone={notice?.tone}>
        {busy ? 'Working. Your wallet may ask you to sign.' : notice?.text}{' '}
        {!busy && notice?.txHash && (
          <a href={`${NETWORK.explorer}/tx/${notice.txHash}`}>See the transaction</a>
        )}
      </p>
    </div>
  );
}
