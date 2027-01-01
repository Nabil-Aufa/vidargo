'use client';

import type { CheckResult } from 'be/check';
import { Status } from 'be/contract/status';
import { needsVideoCheck } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { netOfPlatformFee, readMeter } from 'be/meter';
import { send, type Sendable } from 'be/send';
import { useEffect, useState, type FormEvent } from 'react';

import { parseUsdc, usdc, youtubeUrl } from '@/lib/format';
import { useFeeBps } from '@/lib/hooks';
import { canSettle, disputeIsOpen, roleOf } from '@/lib/stage';
import { useWallet } from '@/lib/wallet';

import { FundForm } from './fund-form';
import { Icon } from './icon';
import { useTask, useToast, type Notice } from './toast';

interface Props {
  record: LicenceRecord;
  now: bigint;
  actions: Actions;
}

/** Only a step that went through gets the tick. Finding nothing new does not. */
function describeCheck({ action, video, txHash }: CheckResult, stage: 'term' | 'late' | 'ready'): Notice {
  switch (action) {
    case 'prove-gone':
      return { tone: 'ok', text: 'YouTube says the video is gone. The meter has stopped.', txHash };
    case 'prove-live':
      return { tone: 'ok', text: 'YouTube says the video is up again. The meter is running.', txHash };
    case 'settle':
      return { tone: 'ok', text: 'The money has been split.', txHash };
  }
  if (video === 'gone') {
    const next = stage === 'ready' ? 'You can split the money now.' : 'The meter stays stopped.';
    return { tone: 'info', text: `Still down on YouTube. ${next}` };
  }
  if (video !== 'live') return { tone: 'info', text: 'Nothing is due right now.' };
  const meaning = {
    term: '. That is fine until the term ends.',
    late: ', so overtime keeps running.',
    ready: ', but the deposit is used up.',
  };
  return { tone: 'info', text: `Still up on YouTube${meaning[stage]}` };
}

/** A refusal that splitting must respect: checked seconds ago, or known to be still up. */
class NotYet extends Error {}

/** Checks the page started by itself, so that a click waits for one instead of racing it. */
const quietChecks = new Map<number, { startedAt: number; done: Promise<unknown> }>();
const QUIET_EVERY_MS = 30_000;

/** Asks the server to look at YouTube and prove what changed. Only `split` lets it move the money. */
async function requestCheck(id: number, mode?: 'split' | 'quiet'): Promise<CheckResult> {
  if (mode !== 'quiet') await quietChecks.get(id)?.done;
  const response = await fetch(`/api/check/${id}${mode ? `?${mode}` : ''}`, { method: 'POST' });
  const body: Partial<CheckResult> & { error?: string } = await response.json();
  const problem = body.error ?? 'The check did not go through.';
  if (response.status === 429 || (!response.ok && body.video === 'live')) throw new NotYet(problem);
  if (!response.ok) throw new Error(problem);
  return body as CheckResult;
}

/**
 * Looks at YouTube when the page opens and when the visitor comes back to it.
 * Speaks up only if the meter changed; the button is there to ask again.
 */
export function useQuietCheck(record: LicenceRecord, onChange: () => Promise<void>) {
  const show = useToast();
  const { id } = record;
  const wanted = needsVideoCheck(record);

  useEffect(() => {
    if (!wanted) return;
    let left = false;
    async function look() {
      const startedAt = Date.now();
      if (document.hidden || startedAt - (quietChecks.get(id)?.startedAt ?? 0) < QUIET_EVERY_MS) return;
      const check = requestCheck(id, 'quiet').catch(() => null);
      quietChecks.set(id, { startedAt, done: check });
      const result = await check;
      if (!result?.action || left) return;
      show(describeCheck(result, 'late'));
      await onChange();
    }
    void look();
    document.addEventListener('visibilitychange', look);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', look);
    };
  }, [id, wanted, show, onChange]);
}

/** Runs one step at a time, says how it went and reads the licence again. */
export function useActions(onDone: () => Promise<void>) {
  const { busy, run } = useTask();
  const show = useToast();

  function attempt(work: () => Promise<Notice>) {
    return run(() => {
      show({ tone: 'busy', text: 'Working. Your wallet may ask you to sign.' });
      return work();
    }, onDone);
  }

  function act<T>(text: string, build: () => Promise<Sendable<T>>) {
    return attempt(async () => {
      const { txHash } = await send(await build());
      return { tone: 'ok', text, txHash };
    });
  }

  return { busy, attempt, act };
}

export type Actions = ReturnType<typeof useActions>;

function onSubmit(handle: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handle(new FormData(event.currentTarget));
  };
}

/** Every step this wallet can take now. The first button is the main one. */
export function LicenceActions({ record, now, actions }: Props) {
  const { address, client, connect } = useWallet();
  const feeBps = useFeeBps();
  const show = useToast();
  const connecting = useTask();
  const { busy, attempt, act } = actions;
  const { id, licence } = record;
  const { terms, status } = licence;

  const role = roleOf(record, address);
  const [checkFailed, setCheckFailed] = useState(false);
  const active = status === Status.Active;
  const stopped = licence.closed_at != null;
  const reading = readMeter(licence, now);
  const canWithdraw = client !== null && role === 'creator' && reading.withdrawable > 0n;

  function check() {
    const stage = canSettle(record, now) ? 'ready' : now < licence.ends_at ? 'term' : 'late';
    return attempt(async () => describeCheck(await requestCheck(id), stage));
  }

  /**
   * Looks at YouTube before splitting, because the contract does not. If that
   * fails, a second press splits anyway, so an outage cannot hold the money. Not while the video is known to be up.
   */
  function split() {
    const settle = () => act('The money has been split.', () => client!.settle({ id }));
    if (!stopped || !needsVideoCheck(record) || checkFailed) return settle();
    return attempt(async () => {
      const result = await requestCheck(id, 'split').catch((error: unknown) => {
        if (error instanceof NotYet) throw error;
        return null;
      });
      if (result?.action) return describeCheck(result, 'ready');
      if (!result?.video) {
        setCheckFailed(true);
        return { tone: 'error', text: 'YouTube could not be checked. Try again later, or split without the check.' };
      }
      const { txHash } = await send(await client!.settle({ id }));
      return { tone: 'ok', text: 'The money has been split.', txHash };
    });
  }

  const resolve = onSubmit((form) => {
    const penalty = parseUsdc(String(form.get('penalty') || '0'));
    if (penalty === null) return show({ tone: 'error', text: 'Enter the penalty as an amount.' });
    const stillInUse = form.get('ruling') === 'in-use';
    if (client) {
      void act('Decision sent.', () => client.resolve({ id, still_in_use: stillInUse, penalty }));
    }
  });

  return (
    <div className="actions">
      {client && status === Status.Offered && role !== 'creator' && role !== 'mediator' && (
        <FundForm record={record} actions={actions} />
      )}

      {client && role === 'mediator' && disputeIsOpen(record, now) && (
        <form onSubmit={resolve} className="stack">
          <fieldset className="field">
            <legend className="label">Your decision</legend>
            <label className="choice">
              <input type="radio" name="ruling" value="in-use" required />
              <span>
                <strong>Still in use</strong>
                <small>{stopped ? 'The meter starts again, late time included' : 'The meter keeps running'}</small>
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="ruling" value="down" />
              <span>
                <strong>Not in use</strong>
                <small>{stopped ? 'The meter stays stopped' : 'The meter keeps running'}</small>
              </span>
            </label>
          </fieldset>
          <label className="field">
            <span className="label">Extra penalty, up to {usdc(reading.refund)} (optional)</span>
            <span className="with-unit">
              <input name="penalty" inputMode="decimal" placeholder="0" />
              <span>USDC</span>
            </span>
          </label>
          <button className="button" disabled={busy}>
            Send decision
          </button>
        </form>
      )}

      <div className="buttons">
        {!client && status !== Status.Settled && status !== Status.Cancelled && (
          <button
            type="button"
            className="button"
            disabled={connecting.busy}
            onClick={() => connecting.run(connect)}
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
                () => show({ tone: 'ok', text: 'Link copied. Send it to the brand with the mediator’s address.' }),
                () => show({ tone: 'error', text: 'Could not copy. Copy the address of this page instead.' }),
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
            Start the term
          </button>
        )}

        {status === Status.Funded && licence.video_id && (
          <a href={youtubeUrl(licence.video_id)} className="button outline" target="_blank" rel="noreferrer">
            Watch on YouTube <Icon name="external" size={18} />
          </a>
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
            onClick={split}
          >
            {checkFailed ? 'Split without the check' : 'Split the money'}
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
        {stopped ? 'Video still up? Object here' : 'Used somewhere else? Report it'}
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
      </form>
    </details>
  );
}
