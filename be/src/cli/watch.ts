/**
 * Watches every licence and carries out whatever step is due.
 * Usage: pnpm watch [--once]
 */
import { readServiceKeys, type ServiceKeys } from '../keys.ts';
import { sweep } from '../sweep.ts';

const INTERVAL_MS = 60_000;
/** After a failure, leave a licence alone so retries cannot burn proof quota. */
const COOL_DOWN_MS = 10 * 60_000;

/** Without keys the web app still works, so stop quietly instead of failing. */
function keysOrExit(): ServiceKeys {
  try {
    return readServiceKeys();
  } catch (error) {
    console.log(`Watcher is off: ${error instanceof Error ? error.message : error}`);
    process.exit(0);
  }
}

const keys = keysOrExit();
const retryAt = new Map<number, number>();

console.log('Watching licences.');
do {
  await sweep(keys, {
    skip: (id) => (retryAt.get(id) ?? 0) > Date.now(),
    onResult: ({ id, action, txHash }) => action && console.log(`#${id} ${action} ${txHash}`),
    onError: (id, message) => {
      retryAt.set(id, Date.now() + COOL_DOWN_MS);
      console.error(`#${id} failed:`, message);
    },
  }).catch((error: unknown) => console.error('Sweep failed:', error));
  if (process.argv.includes('--once')) process.exit(0);
  await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
} while (true);
