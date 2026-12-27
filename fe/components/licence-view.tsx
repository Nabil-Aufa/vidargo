'use client';

import { Status } from 'be/contract/bindings';
import { NETWORK } from 'be/contract/network';
import { PLATFORM } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { readMeter } from 'be/meter';
import Link from 'next/link';

import { dateTime, duration, shortAddress, usdc } from '@/lib/format';
import { useLicence, useNow } from '@/lib/hooks';
import { disputeIsOpen, mediationEndsAt, stageOf } from '@/lib/stage';

import { LicenceActions } from './licence-actions';
import { Meter, type Readout } from './meter';

function Account({ address }: { address: string }) {
  return (
    <a href={`${NETWORK.explorer}/account/${address}`} title={address}>
      {shortAddress(address)}
    </a>
  );
}

function platformNames(platforms: number): string {
  const names = [];
  if (platforms & PLATFORM.youtube) names.push('YouTube');
  if (platforms & PLATFORM.meta) names.push('Facebook and Instagram');
  if (platforms & PLATFORM.tiktok) names.push('TikTok');
  return names.join(', ');
}

/** Only http(s) links become clickable: evidence is typed by a stranger. */
function Evidence({ text }: { text: string }) {
  return /^https?:\/\//i.test(text) ? (
    <a href={text} rel="noreferrer nofollow ugc" target="_blank">
      {text}
    </a>
  ) : (
    <>{text}</>
  );
}

function meterFor(record: LicenceRecord, now: bigint): { main: Readout; readouts: Readout[] } {
  const { licence } = record;
  const { terms } = licence;
  if (licence.status !== Status.Active && licence.status !== Status.Settled) {
    return {
      main: { label: 'Fee', value: usdc(terms.fee) },
      readouts: [
        { label: 'Deposit', value: usdc(terms.deposit) },
        { label: 'Overtime', value: `${usdc(terms.overtime_rate)} / ${duration(terms.period_secs)}` },
      ],
    };
  }
  const reading = readMeter(licence, now);
  const readouts = [
    { label: 'Fee earned', value: usdc(reading.feeEarned) },
    { label: licence.status === Status.Settled ? 'Back to brand' : 'Deposit left', value: usdc(reading.refund) },
  ];
  if (reading.penalty > 0n) readouts.push({ label: 'Penalty', value: usdc(reading.penalty) });
  return { main: { label: 'Overtime owed', value: usdc(reading.overtime) }, readouts };
}

function clockLine(record: LicenceRecord, now: bigint): string | null {
  const { licence, balance } = record;
  if (licence.status !== Status.Active) return null;
  if (disputeIsOpen(record, now)) {
    return `The mediator has ${duration(mediationEndsAt(record) - now)} left.`;
  }
  if (balance.settles_at != null) {
    return now < balance.settles_at ? `Settles in ${duration(balance.settles_at - now)}.` : null;
  }
  return now < licence.ends_at
    ? `Term ends in ${duration(licence.ends_at - now)}.`
    : `Over by ${duration(now - licence.ends_at)}.`;
}

export function LicenceView({ id }: { id: number }) {
  const { state, refresh } = useLicence(id);
  const now = useNow();

  if (state.status === 'loading' || now === null) {
    return <section className="narrow">Reading licence {id} from testnet…</section>;
  }
  if (state.status === 'error') {
    return (
      <section className="narrow">
        <p role="alert">Could not read testnet: {state.message}</p>
        <button type="button" onClick={refresh}>
          Try again
        </button>
      </section>
    );
  }
  if (!state.data) {
    return (
      <section className="narrow">
        <h1>No licence {id}</h1>
        <p>
          It does not exist on this contract. <Link href="/#licences">See the ones that do.</Link>
        </p>
      </section>
    );
  }

  const record = state.data;
  const { licence } = record;
  const { terms } = licence;
  const stage = stageOf(record, now);
  const started = licence.starts_at > 0n;

  return (
    <>
      <section className="hero licence">
        <div>
          <h1>{terms.title}</h1>
          <p>
            {stage.summary} {clockLine(record, now)}
          </p>
          <LicenceActions record={record} now={now} onDone={refresh} />
        </div>
        <Meter lamp={stage.lamp} status={stage.label} {...meterFor(record, now)} />
      </section>

      <section>
        <h2>The agreement</h2>
        <dl className="facts">
          <div>
            <dt>Creator</dt>
            <dd>
              <Account address={licence.creator} />
            </dd>
          </div>
          <div>
            <dt>Brand</dt>
            <dd>{licence.brand ? <Account address={licence.brand} /> : 'Nobody yet'}</dd>
          </div>
          <div>
            <dt>Mediator</dt>
            <dd>
              <Account address={terms.mediator} />
            </dd>
          </div>
          <div>
            <dt>May be used on</dt>
            <dd>{platformNames(terms.platforms)}</dd>
          </div>
          {licence.video_id && (
            <div>
              <dt>Upload</dt>
              <dd>
                <a href={`https://www.youtube.com/watch?v=${licence.video_id}`}>
                  youtu.be/{licence.video_id}
                </a>
              </dd>
            </div>
          )}
          <div>
            <dt>Fee</dt>
            <dd>
              {usdc(terms.fee)} USDC for {duration(terms.term_secs)}
            </dd>
          </div>
          <div>
            <dt>Overtime</dt>
            <dd>
              {usdc(terms.overtime_rate)} USDC per {duration(terms.period_secs)}, up to{' '}
              {usdc(terms.deposit)}
            </dd>
          </div>
          <div>
            <dt>Contest window</dt>
            <dd>{duration(terms.challenge_secs)}</dd>
          </div>
          {started && (
            <div>
              <dt>Term</dt>
              <dd>
                {dateTime(licence.starts_at)} to {dateTime(licence.ends_at)}
              </dd>
            </div>
          )}
          {licence.closed_at != null && (
            <div>
              <dt>Meter stopped</dt>
              <dd>{dateTime(licence.closed_at)}</dd>
            </div>
          )}
          {licence.evidence && (
            <div>
              <dt>Creator’s evidence</dt>
              <dd>
                <Evidence text={licence.evidence} />
              </dd>
            </div>
          )}
        </dl>
      </section>
    </>
  );
}
