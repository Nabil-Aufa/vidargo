import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Status, type Balance, type Licence } from './contract/bindings.ts';
import { decide, needsVideoCheck, PLATFORM } from './decide.ts';

const ENDS = 1_000_000n;
const DAY = 86_400n;

function record(licence: Partial<Licence> = {}, balance: Partial<Balance> = {}, platforms = 1) {
  const terms = { platforms, challenge_secs: 3n * DAY, mediation_secs: 7n * DAY };
  return {
    id: 1,
    licence: { status: Status.Active, ends_at: ENDS, terms, ...licence } as Licence,
    balance: { refundable: 1n, ...balance } as Balance,
  };
}

const late = Number(ENDS + DAY);

test('proves a change, and only a change', () => {
  assert.equal(decide(record(), 'gone', late), 'prove-gone');
  assert.equal(decide(record(), 'live', late), null);
  const closed = record({ closed_at: ENDS }, { settles_at: ENDS + 3n * DAY });
  assert.equal(decide(closed, 'live', late), 'prove-live');
  assert.equal(decide(closed, 'gone', late), null);
});

test('an unreadable video never triggers anything', () => {
  assert.equal(decide(record(), null, late), null);
});

test('a video that came back wins over settling', () => {
  const due = record({ closed_at: ENDS }, { settles_at: ENDS });
  assert.equal(decide(due, 'live', late), 'prove-live');
  assert.equal(decide(due, 'gone', late), 'settle');
});

test('waits for the mediator, but not forever', () => {
  const opened = BigInt(late);
  const disputed = record({ closed_at: ENDS, disputed_at: opened }, { settles_at: ENDS });
  assert.equal(decide(disputed, 'gone', late), null);
  assert.equal(decide(disputed, 'gone', Number(opened + 7n * DAY)), 'settle');
});

test('settles a licence whose deposit is used up', () => {
  assert.equal(decide(record({}, { refundable: 0n }), 'live', late), 'settle');
  assert.equal(decide(record({}, { refundable: 0n }), 'live', Number(ENDS) - 1), null);
});

test('YouTube cannot close a licence that covers other platforms', () => {
  const both = PLATFORM.youtube | PLATFORM.meta;
  assert.equal(needsVideoCheck(record({}, {}, both)), false);
  assert.equal(needsVideoCheck(record({ closed_at: ENDS }, {}, both)), true);
  assert.equal(needsVideoCheck(record({ closed_at: ENDS }, {}, PLATFORM.tiktok)), false);
});

test('ignores licences that are not running', () => {
  assert.equal(decide(record({ status: Status.Settled }), 'gone', late), null);
});
