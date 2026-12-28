/**
 * The contract's money rules, so an interface can tick every second between
 * reads. The contract stays the only source for what is actually paid.
 */
import type { Licence } from './contract/bindings.ts';
import { Status } from './contract/status.ts';

export interface MeterTerms {
  fee: bigint;
  deposit: bigint;
  overtime_rate: bigint;
  period_secs: bigint;
  term_secs: bigint;
}

const min = (a: bigint, b: bigint) => (a < b ? a : b);
const atLeastZero = (value: bigint) => (value > 0n ? value : 0n);

export function feeEarned(terms: MeterTerms, elapsed: bigint): bigint {
  return (terms.fee * min(atLeastZero(elapsed), terms.term_secs)) / terms.term_secs;
}

export function overtimeOwed(terms: MeterTerms, late: bigint, penalty = 0n): bigint {
  const owed = (terms.overtime_rate * atLeastZero(late)) / terms.period_secs;
  return min(owed, terms.deposit - penalty);
}

/** What reaches the creator once the contract has taken the platform's cut. */
export function netOfPlatformFee(gross: bigint, feeBps: number): bigint {
  return gross - (gross * BigInt(feeBps)) / 10_000n;
}

export interface Reading {
  feeEarned: bigint;
  overtime: bigint;
  penalty: bigint;
  /** Gross amount the creator has not taken out yet. */
  withdrawable: bigint;
  /** What the brand would get back at this reading. */
  refund: bigint;
}

/** Reads the meter of a started licence at `now` (unix seconds). */
export function readMeter(licence: Licence, now: bigint): Reading {
  const { terms, penalty } = licence;
  if (licence.status !== Status.Active && licence.status !== Status.Settled) {
    return { feeEarned: 0n, overtime: 0n, penalty: 0n, withdrawable: 0n, refund: 0n };
  }
  const fee = feeEarned(terms, now - licence.starts_at);
  const overtime = overtimeOwed(terms, (licence.closed_at ?? now) - licence.ends_at, penalty);
  return {
    feeEarned: fee,
    overtime,
    penalty,
    withdrawable: fee + overtime + penalty - licence.withdrawn,
    refund: terms.deposit - overtime - penalty,
  };
}
