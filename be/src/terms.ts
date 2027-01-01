import type { Terms } from './contract/bindings.ts';

export const UNITS = { days: 86_400n, minutes: 60n } as const;
export type Unit = keyof typeof UNITS;

/** How long a stopped licence is watched before the money splits. */
export const CONTEST_WINDOWS = ['3', '7', '14'] as const;
export type ContestWindow = (typeof CONTEST_WINDOWS)[number];
export const MEDIATION_WINDOW = 7n;
export const MAX_TERM = 730n;

/**
 * Whether the app itself could have made these terms. The contract accepts
 * far harsher ones, such as a deposit that is gone one second after the term,
 * and anyone can publish those by calling it directly.
 */
export function isOrdinary(terms: Terms): boolean {
  const unit = terms.period_secs;
  if (!Object.values<bigint>(UNITS).includes(unit)) return false;
  return (
    CONTEST_WINDOWS.some((window) => terms.challenge_secs === BigInt(window) * unit) &&
    terms.mediation_secs === MEDIATION_WINDOW * unit &&
    terms.term_secs % unit === 0n &&
    terms.term_secs <= MAX_TERM * unit
  );
}
