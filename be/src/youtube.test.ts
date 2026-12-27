import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classify, readVideoState, videoUrl } from './youtube.ts';

const apiKey = process.env.YOUTUBE_API_KEY;

test('reads real video states from YouTube', { skip: !apiKey && 'YOUTUBE_API_KEY not set' }, async () => {
  const [live, removed, hidden] = await Promise.all([
    readVideoState(apiKey!, 'jNQXAC9IVRw'),
    readVideoState(apiKey!, '6SJNVb0GnPI'),
    readVideoState(apiKey!, 'yZIXLfi8CZQ'),
  ]);
  assert.equal(live, 'live');
  assert.equal(removed, 'gone');
  assert.equal(hidden, 'gone');
});

test('an answer without a result count proves nothing', () => {
  assert.equal(classify('{"error":{"code":403}}'), null);
});

test('refuses ids that could change the request', () => {
  assert.throws(() => videoUrl('jNQXAC9IVR&'));
  assert.throws(() => videoUrl('jNQXAC9IVRw,yZIXLfi8CZQ'));
});
