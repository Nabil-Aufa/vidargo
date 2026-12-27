import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classify, playerBody, readVideoState } from './youtube.ts';

test('reads real video states from YouTube', async () => {
  const [live, removed, hidden] = await Promise.all([
    readVideoState('jNQXAC9IVRw'),
    readVideoState('6SJNVb0GnPI'),
    readVideoState('yZIXLfi8CZQ'),
  ]);
  assert.equal(live, 'live');
  assert.equal(removed, 'removed');
  assert.equal(hidden, 'private');
});

test('a sign-in wall is not mistaken for a private video', () => {
  const wall = '"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"Sign in to confirm"';
  assert.equal(classify(wall), null);
});

test('refuses ids that could change the request', () => {
  assert.throws(() => playerBody('abc","x":"1'));
});
