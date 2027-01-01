'use client';

import { NETWORK } from 'be/contract/deployment';
import { Status } from 'be/contract/status';
import { PLATFORM } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { netOfPlatformFee, readMeter } from 'be/meter';
import type { ReactNode } from 'react';

import { dateTime, duration, inWords, perPeriod, shortAddress, usdc, usdcFine } from '@/lib/format';
import { useFeeBps, useLicence, useNow } from '@/lib/hooks';
import { APP_HOME } from '@/lib/site';
import { clockOf, roleOf, stageOf, type Role, type StageKey } from '@/lib/stage';
import { useWallet } from '@/lib/wallet';
import Link from 'next/link';

import { Art } from './art';
import { Chip } from './chip';
import { Icon } from './icon';
import { ContestForm, LicenceActions, useActions } from './licence-actions';
import { Money } from './money';
import { Timeline } from './timeline';

function External({ href, children, title }: { href: string; children: ReactNode; title?: string }) {
  return (
    <a href={href} title={title}>
      {children} <Icon name="external" size={18} />
    </a>
  );
}

function Account({ address }: { address: string }) {
  return (
    <External href={`${NETWORK.explorer}/account/${address}`} title={address}>
      {shortAddress(address)}
    </External>
  );
}

const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

function platformNames(platforms: number): string {
  const names = [];
  if (platforms & PLATFORM.youtube) names.push('YouTube');
  if (platforms & PLATFORM.meta) names.push('Facebook and Instagram');
  if (platforms & PLATFORM.tiktok) names.push('TikTok');
  return names.join(', ');
}

/** Evidence is typed by a stranger, so only http(s) links become clickable. */
function webLink(text: string): URL | null {
  const url = URL.canParse(text) ? new URL(text) : null;
  return url && /^https?:$/.test(url.protocol) ? url : null;
}

const STRANGER = { rel: 'noreferrer nofollow ugc', target: '_blank' };

function Evidence({ text }: { text: string }) {
  const link = webLink(text);
  return link ? (
    <a href={link.href} {...STRANGER}>
      {text}
    </a>
  ) : (
    <>{text}</>
  );
}

/** What the dispute is about, in the words of whoever is looking. */
function claimFor(role: Role | null, stopped: boolean): [title: string, text: string] {
  if (role === 'mediator') {
    return stopped
      ? ['Is the video still up here?', 'The meter stopped, but the creator says the video is still in use. Open the link, then rule below.']
      : ['Is this use outside the licence?', 'The creator says so. Open the link, then rule below. You can add a penalty.'];
  }
  const title = stopped ? 'The creator says it is still in use here' : 'The creator reports use outside the licence';
  if (role === 'creator') return ['The link you sent', 'The mediator checks it and decides next.'];
  const outcome = stopped
    ? 'The mediator checks this link. If the video is still in use, overtime counts as if the meter never stopped.'
    : 'The mediator checks this link and can take a penalty from the deposit.';
  return [title, role === 'brand' ? `${outcome} If it is yours, take it down.` : outcome];
}

/** The one thing to look at before deciding, on a white tile inside the card. */
function Callout({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="claim">
      <strong>{title}</strong>
      <p>{text}</p>
      {children}
    </div>
  );
}

function Claim({ record }: { record: LicenceRecord }) {
  const { address } = useWallet();
  const { closed_at, evidence } = record.licence;
  const [title, text] = claimFor(roleOf(record, address), closed_at != null);
  const link = webLink(evidence);
  return (
    <Callout title={title} text={text}>
      {link ? (
        <a href={link.href} className="button outline" {...STRANGER}>
          Open {link.hostname.replace(/^www\./, '')} <Icon name="external" size={18} />
        </a>
      ) : (
        <p>“{evidence}”</p>
      )}
    </Callout>
  );
}

/** Nothing checks the content automatically, so the creator has to look. */
function Upload({ record }: { record: LicenceRecord }) {
  const { address } = useWallet();
  const mine = roleOf(record, address) === 'creator';
  return (
    <Callout
      title={mine ? 'Is this your video?' : 'The upload on this licence'}
      text={
        mine
          ? 'Watch it before you start the term, because it cannot be swapped later. If it is the wrong one, cancel and the money goes back.'
          : 'The creator watches it first, then starts the term.'
      }
    >
      <a href={youtubeUrl(record.licence.video_id)} className="button outline" {...STRANGER}>
        Watch on YouTube <Icon name="external" size={18} />
      </a>
    </Callout>
  );
}

interface Figures {
  label: string;
  value: string;
  note: string;
  readouts: [label: string, value: string][];
}

/** The big number of each stage and the smaller ones under it. */
function figuresOf(record: LicenceRecord, stage: StageKey, now: bigint, feeBps: number | null): Figures {
  const { licence } = record;
  const { terms } = licence;
  const total = usdc(terms.fee + terms.deposit);
  const parts = `${usdc(terms.fee)} fee and ${usdc(terms.deposit)} deposit`;
  if (stage === 'offer') return { label: 'The brand locks', value: total, note: parts, readouts: [] };
  if (stage === 'funded') return { label: 'Locked by the brand', value: total, note: parts, readouts: [] };
  if (stage === 'cancelled') return { label: 'It would have locked', value: total, note: parts, readouts: [] };

  const { feeEarned, overtime, penalty, refund } = readMeter(licence, now);
  const rate = `${usdc(terms.overtime_rate)} USDC per ${perPeriod(terms.period_secs)}`;
  const penalties: Figures['readouts'] = penalty > 0n ? [['Penalty', usdc(penalty)]] : [];
  if (stage === 'term') {
    return {
      label: 'Fee earned',
      value: usdcFine(feeEarned),
      note: `Of ${usdc(terms.fee)} USDC, streaming until the term ends`,
      readouts: [
        ['Term ends in', duration(licence.ends_at - now)],
        ['Deposit locked', usdc(refund)],
        ...penalties,
      ],
    };
  }
  if (stage === 'settled') {
    const gross = feeEarned + overtime + penalty;
    return {
      label: 'To the creator',
      value: usdc(feeBps === null ? gross : netOfPlatformFee(gross, feeBps)),
      note: feeBps === null ? 'Before the platform fee' : `After the ${feeBps / 100}% platform fee`,
      readouts: [['Overtime paid', usdc(overtime)], ['Back to the brand', usdc(refund)], ...penalties],
    };
  }
  const readouts: Figures['readouts'] = [
    ['Fee earned', usdc(feeEarned)],
    ['Deposit left', usdc(refund)],
    ...penalties,
  ];
  if (stage === 'overtime' && refund > 0n) {
    readouts.push(['Deposit runs out in', duration((refund * terms.period_secs) / terms.overtime_rate)]);
  }
  return {
    label: 'Overtime owed',
    value: usdcFine(overtime),
    note: stage === 'overtime' && refund > 0n ? `${rate} until the video comes down` : `At ${rate}`,
    readouts,
  };
}

/** What follows, for someone who has never seen a licence. */
function nextSteps(record: LicenceRecord, stage: StageKey): [title: string, text: string][] {
  const { terms } = record.licence;
  const contest = inWords(terms.challenge_secs);
  const rate = `${usdc(terms.overtime_rate)} USDC per ${perPeriod(terms.period_secs)}`;
  const down: [string, string] =
    terms.platforms === PLATFORM.youtube
      ? ['The video comes down', 'A signed proof from YouTube stops the meter. The brand can also report it.']
      : ['The brand reports it is down', 'That stops the meter on every platform at once.'];
  const window: [string, string] = [
    `The creator has ${contest} to contest`,
    'If the video is still in use, the meter restarts as if it never stopped.',
  ];
  const split: [string, string] = [
    'The money splits',
    'The creator keeps the fee and the overtime. The brand gets the rest of the deposit.',
  ];
  const late: [string, string] = ['The term ends', `If the video is still up, overtime starts at ${rate}.`];
  const steps: Record<StageKey, [string, string][]> = {
    offer: [
      ['A brand accepts', 'It locks the fee and the deposit in one step.'],
      ['The creator confirms the video', 'That starts the term, and the fee begins to stream.'],
      late,
    ],
    funded: [['The creator confirms the video', 'That starts the term, and the fee begins to stream.'], late, down],
    term: [late, down, window],
    overtime: [down, window, split],
    stopped: [window, split],
    dispute: [
      ['The mediator rules', 'Either the meter runs on, or the closing stands. They can add a penalty.'],
      split,
    ],
    ready: [split],
    settled: [],
    cancelled: [],
  };
  return steps[stage];
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty">
      <Art name="offer" />
      <h1>{title}</h1>
      {children}
    </div>
  );
}

function Loaded({ record, now, refresh }: { record: LicenceRecord; now: bigint; refresh(): Promise<void> }) {
  const actions = useActions(refresh);
  const feeBps = useFeeBps();
  const { licence } = record;
  const { terms } = licence;
  const stage = stageOf(record, now);
  const figures = figuresOf(record, stage.key, now, feeBps);
  const steps = nextSteps(record, stage.key);
  const started = licence.starts_at > 0n;

  return (
    <>
      <section className="hero" data-stage={stage.key}>
        <Art name={stage.art} />
        <div className="hero-text">
          <Chip stage={stage} />
          <h1>{terms.title}</h1>
          <p>
            {stage.summary} {stage.key === 'dispute' && `${clockOf(record, now)}.`}
          </p>
          {stage.key === 'dispute' && <Claim record={record} />}
          {stage.key === 'funded' && licence.video_id && <Upload record={record} />}
          <div>
            <p>{figures.label}</p>
            <Money value={figures.value} />
            <p>{figures.note}</p>
          </div>
          <LicenceActions record={record} now={now} actions={actions} />
        </div>
      </section>

      {started && <Timeline record={record} now={now} />}
      {figures.readouts.length > 0 && (
        <dl className="readouts">
          {figures.readouts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="columns">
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
            {licence.video_id && (
              <div>
                <dt>Upload</dt>
                <dd>
                  <External href={youtubeUrl(licence.video_id)}>
                    youtu.be/{licence.video_id}
                  </External>
                </dd>
              </div>
            )}
            <div>
              <dt>May be used on</dt>
              <dd>{platformNames(terms.platforms)}</dd>
            </div>
            <div>
              <dt>Fee</dt>
              <dd>
                {usdc(terms.fee)} USDC for {inWords(terms.term_secs)}
              </dd>
            </div>
            <div>
              <dt>Overtime</dt>
              <dd>
                {usdc(terms.overtime_rate)} USDC per {perPeriod(terms.period_secs)}, up to {usdc(terms.deposit)}
              </dd>
            </div>
            <div>
              <dt>Contest window</dt>
              <dd>{inWords(terms.challenge_secs)}</dd>
            </div>
            <div>
              <dt>Mediator’s deadline</dt>
              <dd>{inWords(terms.mediation_secs)}</dd>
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

        {licence.status !== Status.Settled && licence.status !== Status.Cancelled && (
          <section>
            <h2>What happens next</h2>
            <ol className="steps">
              {steps.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <ContestForm record={record} now={now} actions={actions} />
          </section>
        )}
      </div>
    </>
  );
}

export function LicenceView({ id }: { id: number }) {
  const { state, refresh } = useLicence(id);
  const now = useNow();

  if (state.status === 'error') {
    return (
      <Message title="Could not read testnet">
        <p className="lead">{state.message}</p>
        <button type="button" className="button" onClick={refresh}>
          Try again
        </button>
      </Message>
    );
  }
  if (state.status === 'loading' || now === null) {
    return (
      <div className="hero ghost" aria-busy="true">
        <p className="lead">Reading licence {id} from testnet…</p>
      </div>
    );
  }
  if (!state.data) {
    return (
      <Message title={`No licence ${id}`}>
        <p className="lead">It does not exist on this contract.</p>
        <Link href={APP_HOME} className="button">
          See the ones that do
        </Link>
      </Message>
    );
  }
  return <Loaded record={state.data} now={now} refresh={refresh} />;
}
