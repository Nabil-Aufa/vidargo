import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Terms } from './contract/bindings.ts';
import { isOrdinary } from './terms.ts';

const DAY = 86_400n;

function terms(changes: Partial<Terms> = {}): Terms {
  return {
    period_secs: DAY,
    term_secs: 30n * DAY,
    challenge_secs: 7n * DAY,
    mediation_secs: 7n * DAY,
    ...changes,
  } as Terms;
}

test('accepts what the app offers, in days and in minutes', () => {
  for (const window of [3n, 7n, 14n]) assert.ok(isOrdinary(terms({ challenge_secs: window * DAY })));
  const minutes = { period_secs: 60n, term_secs: 120n, challenge_secs: 180n, mediation_secs: 420n };
  assert.ok(isOrdinary(terms(minutes)));
});

test('flags terms that only a direct call could make', () => {
  assert.equal(isOrdinary(terms({ period_secs: 1n })), false);
  assert.equal(isOrdinary(terms({ challenge_secs: 60n * DAY })), false);
  assert.equal(isOrdinary(terms({ challenge_secs: 1n })), false);
  assert.equal(isOrdinary(terms({ mediation_secs: 60n * DAY })), false);
  assert.equal(isOrdinary(terms({ term_secs: 30n * DAY + 1n })), false);
  assert.equal(isOrdinary(terms({ term_secs: 731n * DAY })), false);
});
