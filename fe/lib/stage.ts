import { Status } from 'be/contract/bindings';
import type { LicenceRecord } from 'be/licences';

export type Lamp = 'off' | 'running' | 'overtime' | 'stopped';

export interface Stage {
  lamp: Lamp;
  label: string;
  /** What is happening, in one sentence. */
  summary: string;
}

export function mediationEndsAt({ licence }: LicenceRecord): bigint {
  return licence.disputed_at == null
    ? 0n
    : licence.disputed_at + licence.terms.mediation_secs;
}

export function disputeIsOpen(record: LicenceRecord, now: bigint): boolean {
  return record.licence.status === Status.Active && now < mediationEndsAt(record);
}

export function stageOf(record: LicenceRecord, now: bigint): Stage {
  const { licence, balance } = record;
  switch (licence.status) {
    case Status.Offered:
      return { lamp: 'off', label: 'Open offer', summary: 'Waiting for a brand to accept and lock the money.' };
    case Status.Funded:
      return { lamp: 'off', label: 'Funded', summary: 'Waiting for the creator to confirm the video. The term has not started.' };
    case Status.Settled:
      return { lamp: 'stopped', label: 'Settled', summary: 'The money has been split. Nothing is left to do.' };
    case Status.Cancelled:
      return { lamp: 'off', label: 'Cancelled', summary: 'Called off before the term started. Any locked money went back.' };
  }
  if (disputeIsOpen(record, now)) {
    return { lamp: 'stopped', label: 'In dispute', summary: 'Settlement is frozen until the mediator rules or runs out of time.' };
  }
  if (licence.closed_at != null) {
    const due = balance.settles_at != null && now >= balance.settles_at;
    return due
      ? { lamp: 'stopped', label: 'Ready to settle', summary: 'The contest window is over. Anyone can split the money now.' }
      : { lamp: 'stopped', label: 'Meter stopped', summary: 'Reported or proven down. The creator can still contest it.' };
  }
  if (now < licence.ends_at) {
    return { lamp: 'running', label: 'In term', summary: 'The brand may use the video. The fee streams to the creator.' };
  }
  return { lamp: 'overtime', label: 'Overtime', summary: 'The term is over and the video is not down. The deposit is draining.' };
}
