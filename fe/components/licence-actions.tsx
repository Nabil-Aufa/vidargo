'use client';

import type { CheckResult } from 'be/check';
import { NETWORK } from 'be/contract/deployment';
import { Status } from 'be/contract/status';
import { needsVideoCheck, PLATFORM } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { netOfPlatformFee, readMeter } from 'be/meter';
import { send, type Sendable } from 'be/send';
import { useState, type FormEvent } from 'react';

import { parseUsdc, readableError, usdc, youtubeId } from '@/lib/format';
import { useFeeBps } from '@/lib/hooks';
import { canSettle, disputeIsOpen, roleOf } from '@/lib/stage';
import { useWallet } from '@/lib/wallet';

import { Icon } from './icon';

interface Notice {
  tone: 'ok' | 'error';
  text: string;
  txHash?: string | null;
}

interface Props {
  record: LicenceRecord;
  now: bigint;
  actions: Actions;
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

/** Runs one step at a time and keeps what to say about it. */
export function useActions(onDone: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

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

  return { busy, notice, setNotice, attempt, act };
}

export type Actions = ReturnType<typeof useActions>;

function onSubmit(handle: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handle(new FormData(event.currentTarget));
  };
}

function NoticeLine({ busy, notice }: Actions) {
  return (
    <div aria-live="polite" className="notice-slot">
      {busy ? (
        <p className="notice">
          <Icon name="spinner" size={24} />
          Working. Your wallet may ask you to sign.
        </p>
      ) : (
        notice && (
          <p className="notice" data-tone={notice.tone}>
            <Icon name={notice.tone === 'ok' ? 'check-circle' : 'warning'} size={24} />
            <span>
              {notice.text}{' '}
              {notice.txHash && <a href={`${NETWORK.explorer}/tx/${notice.txHash}`}>See the transaction</a>}
            </span>
          </p>
        )
      )}
    </div>
  );
}

/** Every step this wallet can take now. The first button is the main one. */
export function LicenceActions({ record, now, actions }: Props) {
  const { address, client, connect } = useWallet();
  const feeBps = useFeeBps();
  const { busy, setNotice, attempt, act } = actions;
  const { id, licence } = record;
  const { terms, status } = licence;

  const role = roleOf(record, address);
  const active = status === Status.Active;
  const stopped = licence.closed_at != null;
  const reading = readMeter(licence, now);
  const canWithdraw = client !== null && role === 'creator' && reading.withdrawable > 0n;

  function check() {
    return attempt(async () => {
      const response = await fetch(`/api/check/${id}`, { method: 'POST' });
      const body: CheckResult & { error?: string } = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'The check did not go through.');
      return { tone: 'ok', text: describeCheck(body), txHash: body.txHash };
    });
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
      {client && status === Status.Offered && role !== 'creator' && role !== 'mediator' && (
        <form onSubmit={fund} className="stack">
          {(terms.platforms & PLATFORM.youtube) !== 0 && (
            <label className="field">
              <span className="label">Link to the upload on your YouTube channel</span>
              <input name="video" required placeholder="https://youtu.be/…" />
              <small>Public or unlisted. To close the licence later, delete it or make it private.</small>
            </label>
          )}
          <button className="button" disabled={busy}>
            Accept and lock {usdc(terms.fee + terms.deposit)} USDC
          </button>
        </form>
      )}

      {client && role === 'mediator' && disputeIsOpen(record, now) && (
        <form onSubmit={resolve} className="stack">
          <fieldset className="field">
            <legend className="label">Your ruling</legend>
            <label className="choice">
              <input type="radio" name="ruling" value="in-use" required />
              <span>
                <strong>Still in use</strong>
                <small>The meter runs as if it never stopped</small>
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="ruling" value="down" />
              <span>
                <strong>Not in use</strong>
                <small>Any closing stands</small>
              </span>
            </label>
          </fieldset>
          <label className="field">
            <span className="label">Penalty, up to {usdc(reading.refund)}</span>
            <span className="with-unit">
              <input name="penalty" inputMode="decimal" placeholder="0" />
              <span>USDC</span>
            </span>
          </label>
          <button className="button" disabled={busy}>
            Record ruling
          </button>
        </form>
      )}

      <div className="buttons">
        {!client && status !== Status.Settled && status !== Status.Cancelled && (
          <button
            type="button"
            className="button"
            onClick={() =>
              connect().catch((cause: unknown) =>
                setNotice({ tone: 'error', text: readableError(cause) }),
              )
            }
          >
            {status === Status.Offered ? 'Connect wallet to accept' : 'Connect wallet to act'}
          </button>
        )}

        {client && status === Status.Offered && role === 'creator' && (
          <button
            type="button"
            className="button"
            onClick={() =>
              navigator.clipboard.writeText(window.location.href).then(
                () => setNotice({ tone: 'ok', text: 'Link copied. Send it to the brand.' }),
                () => setNotice({ tone: 'error', text: 'Could not copy. Copy the address of this page instead.' }),
              )
            }
          >
            Copy link for the brand
          </button>
        )}

        {client && status === Status.Funded && role === 'creator' && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => act('Confirmed. The term has started.', () => client.start({ id }))}
          >
            {licence.video_id ? 'This is my video, start the term' : 'Start the term'}
          </button>
        )}

        {client && active && !stopped && role === 'brand' && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => act('Reported. The meter has stopped.', () => client.report_down({ id }))}
          >
            Report that it is down everywhere
          </button>
        )}

        {client && canSettle(record, now) && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => act('The money has been split.', () => client.settle({ id }))}
          >
            Split the money
          </button>
        )}

        {canWithdraw && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => act('Paid to your wallet.', () => client.withdraw({ id }))}
          >
            Withdraw{feeBps !== null && ` ${usdc(netOfPlatformFee(reading.withdrawable, feeBps))} USDC`}
          </button>
        )}

        {needsVideoCheck(record) && (
          <button type="button" className="button outline" disabled={busy} onClick={check}>
            Check YouTube now
          </button>
        )}

        {client &&
          address &&
          (status === Status.Offered || status === Status.Funded) &&
          (role === 'creator' || role === 'brand') && (
            <button
              type="button"
              className="button outline"
              disabled={busy}
              onClick={() => act('Cancelled.', () => client.cancel({ id, caller: address }))}
            >
              Cancel licence
            </button>
          )}
      </div>

      {canWithdraw && feeBps !== null && status !== Status.Settled && (
        <small>After the {feeBps / 100}% platform fee.</small>
      )}
      <NoticeLine {...actions} />
    </div>
  );
}

/** The creator's way to the mediator. */
export function ContestForm({ record, now, actions }: Props) {
  const { address, client } = useWallet();
  const { id, licence, balance } = record;
  const stopped = licence.closed_at != null;
  const windowOver = balance.settles_at != null && now >= balance.settles_at;
  const open =
    client &&
    roleOf(record, address) === 'creator' &&
    licence.status === Status.Active &&
    !disputeIsOpen(record, now) &&
    !licence.closing_contested &&
    !windowOver;
  if (!open) return null;

  const contest = onSubmit((form) => {
    const evidence = String(form.get('evidence') ?? '').trim();
    void actions.act('Sent to the mediator.', () => client.contest({ id, evidence }));
  });

  return (
    <details className="disclosure">
      <summary>
        {stopped ? 'Contest this closing' : 'Report use outside the licence'}
        <Icon name="caret" size={22} />
      </summary>
      <form onSubmit={contest} className="stack">
        <label className="field">
          <span className="label">Link to where the video is running</span>
          <input name="evidence" required maxLength={300} placeholder="https://…" />
        </label>
        <button className="button" disabled={actions.busy}>
          Ask the mediator
        </button>
        {(actions.busy || actions.notice?.tone === 'error') && <NoticeLine {...actions} />}
      </form>
    </details>
  );
}
