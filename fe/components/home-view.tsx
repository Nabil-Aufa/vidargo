'use client';

import type { LicenceRecord } from 'be/licences';
import { readMeter } from 'be/meter';
import Link from 'next/link';
import { useState } from 'react';

import { perPeriod, usdc, usdcFine } from '@/lib/format';
import { RECENT, useLicences, useNow } from '@/lib/hooks';
import { clockOf, roleOf, stageOf, taskOf, type Role, type Stage } from '@/lib/stage';
import { useWallet } from '@/lib/wallet';

import { Art } from './art';
import { Chip } from './chip';
import { Icon } from './icon';
import { Money } from './money';
import { Segments } from './segments';

interface Item {
  record: LicenceRecord;
  stage: Stage;
  role: Role | null;
  task: string | null;
  overtime: bigint;
}

const ROLES: Record<Role, string> = {
  creator: 'You are the creator',
  brand: 'You are the brand',
  mediator: 'You are the mediator',
};

/** The one amount that matters at this stage. */
function amountOf({ record, stage, overtime }: Item, now: bigint): string {
  const { terms } = record.licence;
  switch (stage.key) {
    case 'offer':
    case 'cancelled':
      return `${usdc(terms.fee)} fee`;
    case 'funded':
      return `${usdc(terms.fee + terms.deposit)} locked`;
    case 'term':
      return `${usdc(readMeter(record.licence, now).feeEarned)} earned`;
    case 'dispute':
      return `${usdc(terms.deposit)} at stake`;
    default:
      return `${usdc(overtime)} overtime`;
  }
}

/** The large figure on the first card, which has the room for it. */
function figureOf({ record, stage, overtime }: Item): [label: string, value: string] {
  const { fee, deposit } = record.licence.terms;
  switch (stage.key) {
    case 'overtime':
      return ['Overtime owed', usdcFine(overtime)];
    case 'offer':
      return ['Fee', usdc(fee)];
    case 'funded':
      return ['Locked by the brand', usdc(fee + deposit)];
    case 'dispute':
      return ['Deposit at stake', usdc(deposit)];
    default:
      return ['Fee and deposit', usdc(fee + deposit)];
  }
}

function headline(items: Item[], mine: boolean, connected: boolean): { title: string; text: string } {
  if (!connected) {
    return { title: 'Licences on testnet', text: 'Anyone can look. Connect your wallet to see yours and act on them.' };
  }
  if (!mine) return { title: 'Everything on testnet', text: 'Every licence is public, including other people’s.' };
  const late = items.filter(({ stage }) => stage.key === 'overtime');
  const waiting = items.filter(({ task, stage }) => task !== null && stage.key !== 'overtime').length;
  const more = waiting === 0 ? '' : ` ${waiting === 1 ? 'One more licence is' : `${waiting} more licences are`} waiting for you.`;
  if (late.length > 0) {
    const [first] = late;
    const terms = first!.record.licence.terms;
    const rate = `${usdc(terms.overtime_rate)} USDC per ${perPeriod(terms.period_secs)}`;
    const text =
      late.length > 1 || first!.role === 'mediator'
        ? 'Each deposit is draining until its video comes down.'
        : first!.role === 'brand'
          ? `It costs you ${rate} until it comes down.`
          : `It pays you ${rate} until it comes down.`;
    return {
      title: late.length === 1 ? 'One video is still up past its term' : `${late.length} videos are still up past their term`,
      text: text + more,
    };
  }
  if (waiting > 0) {
    return {
      title: waiting === 1 ? 'One licence is waiting for you' : `${waiting} licences are waiting for you`,
      text: 'Nothing is in overtime.',
    };
  }
  return { title: 'Nothing needs you right now', text: 'Every video is within its term or already settled.' };
}

function Card({ item, now, lead }: { item: Item; now: bigint; lead: boolean }) {
  const { record, stage, task } = item;
  const [label, value] = figureOf(item);
  return (
    <Link href={`/licence/${record.id}`} className={lead ? 'card lead-card' : 'card'}>
      <Chip stage={stage} />
      <Art name={stage.art} />
      <div className="card-text">
        {(lead || stage.key === 'overtime') && (
          <>
            <p>{label}</p>
            <Money value={value} />
          </>
        )}
        <h2>{record.licence.terms.title}</h2>
        <p>{task ?? clockOf(record, now) ?? amountOf(item, now)}</p>
      </div>
    </Link>
  );
}

function Row({ item, now }: { item: Item; now: bigint }) {
  const { record, stage, role, task } = item;
  return (
    <li>
      <Link href={`/licence/${record.id}`} className="row">
        <span className="row-title">
          <strong>{record.licence.terms.title}</strong>
          <small>{role ? ROLES[role] : `Licence ${record.id}`}</small>
        </span>
        <Chip stage={stage} />
        <span className={task ? 'row-when urgent' : 'row-when'}>{task ?? clockOf(record, now)}</span>
        <span className="row-money">{amountOf(item, now)}</span>
        <Icon name="arrow" size={22} />
      </Link>
    </li>
  );
}

export function HomeView() {
  const { address } = useWallet();
  const { state, refresh } = useLicences();
  const now = useNow();
  const [scope, setScope] = useState<'mine' | 'all'>('mine');

  if (state.status === 'error') {
    return (
      <div className="empty">
        <Art name="dispute" />
        <h1>Could not read testnet</h1>
        <p className="lead">{state.message}</p>
        <button type="button" className="button" onClick={refresh}>
          Try again
        </button>
      </div>
    );
  }
  if (state.status === 'loading' || now === null) {
    return (
      <div aria-busy="true">
        <header className="page-head">
          <h1>Licences</h1>
          <p className="lead">Reading the contract on testnet…</p>
        </header>
        <div className="cards">
          <div className="card lead-card ghost" />
          <div className="card ghost" />
        </div>
      </div>
    );
  }

  const mine = address !== null && scope === 'mine';
  const items = state.data
    .map((record): Item => {
      const role = roleOf(record, address);
      const { overtime } = readMeter(record.licence, now);
      return { record, role, overtime, stage: stageOf(record, now), task: taskOf(record, role, now) };
    })
    .filter(({ role }) => !mine || role !== null)
    // Overtime first, then what waits for this wallet, then the newest.
    .sort((a, b) => urgency(b) - urgency(a));

  const cards = items.filter((item) => urgency(item) > 0).slice(0, 2);
  const rows = items.filter((item) => !cards.includes(item));
  const { title, text } = headline(items, mine, address !== null);

  return (
    <>
      <header className="page-head">
        <h1>{mine && items.length === 0 ? 'No licences with this wallet yet' : title}</h1>
        <p className="lead">
          {mine && items.length === 0 ? 'Create one, or open the link a creator sent you.' : text}
        </p>
      </header>

      {cards.length > 0 && (
        <div className="cards" data-count={cards.length}>
          {cards.map((item, i) => (
            <Card key={item.record.id} item={item} now={now} lead={i === 0} />
          ))}
        </div>
      )}

      <section className="list">
        <div className="list-head">
          <h2>{cards.length > 0 ? 'Other licences' : 'All licences'}</h2>
          {address !== null && (
            <Segments
              legend="Which licences to show"
              hideLegend
              value={scope}
              onChange={setScope}
              options={[['mine', 'Mine'], ['all', 'All']]}
            />
          )}
        </div>
        {rows.length > 0 ? (
          <ul>
            {rows.map((item) => (
              <Row key={item.record.id} item={item} now={now} />
            ))}
          </ul>
        ) : (
          <p className="note">
            {items.length > 0 ? 'That is all of them.' : 'Nothing here yet.'}{' '}
            <Link href="/new">Create a licence</Link>
          </p>
        )}
        {state.data.length === RECENT && <p className="note">Showing the newest {RECENT} licences on the contract.</p>}
      </section>
    </>
  );
}

function urgency({ stage, task }: Item): number {
  return (stage.key === 'overtime' ? 2 : 0) + (task ? 1 : 0);
}
