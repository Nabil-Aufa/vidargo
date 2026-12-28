import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Status, type Licence } from './contract/bindings.ts';
import { netOfPlatformFee, readMeter } from './meter.ts';

const DAY = 86_400n;
const USDC = 10_000_000n;

/** Same numbers as the contract's own tests: 100 fee, 50 deposit, 5 a day. */
function licence(changes: Partial<Licence> = {}): Licence {
  return {
    status: Status.Active,
    starts_at: 0n,
    ends_at: 30n * DAY,
    penalty: 0n,
    withdrawn: 0n,
    terms: {
      fee: 100n * USDC,
      deposit: 50n * USDC,
      overtime_rate: 5n * USDC,
      period_secs: DAY,
      term_secs: 30n * DAY,
    },
    ...changes,
  } as Licence;
}

test('matches the contract through the term, overtime and the cap', () => {
  assert.equal(readMeter(licence(), 15n * DAY).feeEarned, 50n * USDC);
  assert.equal(readMeter(licence(), 30n * DAY).overtime, 0n);
  assert.equal(readMeter(licence(), 30n * DAY + DAY / 2n).overtime, (5n * USDC) / 2n);
  assert.equal(readMeter(licence(), 400n * DAY).overtime, 50n * USDC);
  assert.equal(readMeter(licence(), 400n * DAY).refund, 0n);
});

test('a stopped meter stays where it stopped', () => {
  const reading = readMeter(licence({ closed_at: 34n * DAY }), 36n * DAY);
  assert.equal(reading.overtime, 20n * USDC);
  assert.equal(reading.refund, 30n * USDC);
});

test('a penalty leaves less deposit for overtime', () => {
  assert.equal(readMeter(licence({ penalty: 15n * USDC }), 100n * DAY).overtime, 35n * USDC);
});

test('takes the platform cut the way the contract does', () => {
  assert.equal(netOfPlatformFee(1_421_875_000n, 100), 1_407_656_250n);
  // The contract rounds its own cut down, so tiny amounts are free of it.
  assert.equal(netOfPlatformFee(99n, 100), 99n);
});
