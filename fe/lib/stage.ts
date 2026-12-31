import { Status } from 'be/contract/status';
import type { LicenceRecord } from 'be/licences';
import { readMeter } from 'be/meter';

import type { ArtName } from '@/components/art';
import type { IconName } from '@/components/icon';

import { duration } from './format';

export type StageKey =
  | 'offer'
  | 'funded'
  | 'term'
  | 'overtime'
  | 'stopped'
  | 'dispute'
  | 'ready'
  | 'settled'
  | 'cancelled';

export interface Stage {
  key: StageKey;
  label: string;
  /** What is happening, in one sentence. */
  summary: string;
  icon: IconName;
  art: ArtName;
}

const STAGES: Record<StageKey, Omit<Stage, 'key'>> = {
  offer: { label: 'Open offer', summary: 'Waiting for a brand to accept and lock the money.', icon: 'dashed', art: 'offer' },
  funded: { label: 'Funded', summary: 'Waiting for the creator to confirm the video. The term has not started.', icon: 'lock', art: 'funded' },
  term: { label: 'In term', summary: 'The brand may use the video. The fee streams to the creator.', icon: 'play', art: 'term' },
  overtime: { label: 'Overtime', summary: 'The term is over and the video is not down. The deposit is draining.', icon: 'warning', art: 'overtime' },
  stopped: { label: 'Meter stopped', summary: 'Reported or proven down. The creator can still contest it.', icon: 'hourglass', art: 'contest' },
  dispute: { label: 'In dispute', summary: 'Settlement is frozen until the mediator rules or runs out of time.', icon: 'pause', art: 'dispute' },
  ready: { label: 'Ready to settle', summary: 'The contest window is over. Anyone can split the money now.', icon: 'split', art: 'settled' },
  settled: { label: 'Settled', summary: 'The money has been split between the creator and the brand.', icon: 'check-circle', art: 'settled' },
  cancelled: { label: 'Cancelled', summary: 'Called off before the term started. Any locked money went back.', icon: 'x-circle', art: 'offer' },
};

export function mediationEndsAt({ licence }: LicenceRecord): bigint {
  return licence.disputed_at == null
    ? 0n
    : licence.disputed_at + licence.terms.mediation_secs;
}

export function disputeIsOpen(record: LicenceRecord, now: bigint): boolean {
  return record.licence.status === Status.Active && now < mediationEndsAt(record);
}

/** The video is still up but the deposit has nothing left to pay with. */
export function depositUsedUp({ licence }: LicenceRecord, now: bigint): boolean {
  return (
    licence.status === Status.Active &&
    licence.closed_at == null &&
    now >= licence.ends_at &&
    readMeter(licence, now).refund === 0n
  );
}

export function canSettle(record: LicenceRecord, now: bigint): boolean {
  const { licence, balance } = record;
  if (licence.status !== Status.Active || disputeIsOpen(record, now)) return false;
  return (balance.settles_at != null && now >= balance.settles_at) || depositUsedUp(record, now);
}

function stageKey(record: LicenceRecord, now: bigint): StageKey {
  const { licence, balance } = record;
  switch (licence.status) {
    case Status.Offered:
      return 'offer';
    case Status.Funded:
      return 'funded';
    case Status.Settled:
      return 'settled';
    case Status.Cancelled:
      return 'cancelled';
  }
  if (disputeIsOpen(record, now)) return 'dispute';
  if (licence.closed_at != null) {
    return balance.settles_at != null && now >= balance.settles_at ? 'ready' : 'stopped';
  }
  return now < licence.ends_at ? 'term' : 'overtime';
}

export function stageOf(record: LicenceRecord, now: bigint): Stage {
  const key = stageKey(record, now);
  const stage = { key, ...STAGES[key] };
  if (key === 'overtime' && depositUsedUp(record, now)) {
    stage.summary = 'The video is not down, and the whole deposit has gone to the creator. Anyone can split the money now.';
  }
  return stage;
}

/** Time left or passed, for the stages that have a clock. */
export function clockOf(record: LicenceRecord, now: bigint): string | null {
  const { licence, balance } = record;
  if (licence.status !== Status.Active) return null;
  if (disputeIsOpen(record, now)) {
    return `The mediator has ${duration(mediationEndsAt(record) - now)} left`;
  }
  if (balance.settles_at != null) {
    return now < balance.settles_at ? `Settles in ${duration(balance.settles_at - now)}` : null;
  }
  return now < licence.ends_at
    ? `Ends in ${duration(licence.ends_at - now)}`
    : `Over by ${duration(now - licence.ends_at)}`;
}

export type Role = 'creator' | 'brand' | 'mediator';

export function roleOf({ licence }: LicenceRecord, address: string | null): Role | null {
  if (address === null) return null;
  if (address === licence.creator) return 'creator';
  if (address === licence.brand) return 'brand';
  return address === licence.terms.mediator ? 'mediator' : null;
}

/** What this wallet should do next on a licence, or null if it can wait. */
export function taskOf(record: LicenceRecord, role: Role | null, now: bigint): string | null {
  if (role === null) return null;
  if (canSettle(record, now)) return 'Split the money now';
  const { key } = stageOf(record, now);
  if (key === 'funded' && role === 'creator') return 'Confirm the video to start the term';
  if (key === 'overtime' && role === 'brand') return 'Take the video down to stop paying';
  if (key === 'dispute' && role === 'brand') return 'See what the creator reported';
  if (key === 'dispute' && role === 'mediator') {
    return `Rule within ${duration(mediationEndsAt(record) - now)}`;
  }
  return null;
}
