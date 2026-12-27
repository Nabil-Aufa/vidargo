import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { template } from './claim.ts';
import type { VideoState } from './youtube.ts';

const fixtures = new URL('../../sc/contracts/license/src/test/fixtures/', import.meta.url);

for (const state of ['live', 'gone'] satisfies VideoState[]) {
  test(`the ${state} template matches a request Reclaim really signed`, () => {
    const signed = (part: string) =>
      readFileSync(new URL(`${state}_${part}.txt`, fixtures)).toString('hex');
    assert.deepEqual(template(state), {
      before_id: signed('before_id'),
      after_id: signed('after_id'),
    });
  });
}
