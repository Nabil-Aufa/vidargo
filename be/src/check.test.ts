import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkLicence } from './check.ts';
import { Status, type Client } from './contract/bindings.ts';
import { PLATFORM } from './decide.ts';
import type { ProverKeys } from './prover.ts';

const ok = <T>(value: T) => ({ isErr: () => false, unwrap: () => value });

/** A stopped licence whose time to object is over, so only the split is left. */
function readyToSplit() {
  let splits = 0;
  const licence = {
    status: Status.Active,
    ends_at: 1n,
    closed_at: 1n,
    disputed_at: null,
    terms: { platforms: PLATFORM.meta },
  };
  const client = {
    licence: async () => ({ result: ok(licence) }),
    balance: async () => ({ result: ok({ refundable: 1n, settles_at: 2n }) }),
    settle: async () => ({
      result: ok(undefined),
      signAndSend: async () => {
        splits++;
        return { result: ok(undefined), sendTransactionResponse: { hash: 'hash' } };
      },
    }),
  } as unknown as Client;
  return { client, splits: () => splits };
}

test('looking never splits the money', async () => {
  const { client, splits } = readyToSplit();
  const result = await checkLicence(1, client, {} as ProverKeys, false);
  assert.equal(result?.action, null);
  assert.equal(splits(), 0);
});

test('the watcher splits once the time is over', async () => {
  const { client, splits } = readyToSplit();
  const result = await checkLicence(1, client, {} as ProverKeys);
  assert.equal(result?.action, 'settle');
  assert.equal(splits(), 1);
});
