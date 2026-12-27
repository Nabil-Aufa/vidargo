/**
 * Watches every licence and carries out whatever step is due.
 * Usage: pnpm watch [--once]
 */
import { checkLicence } from '../check.ts';
import { readServiceKeys, senderClient, type ServiceKeys } from '../keys.ts';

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
const client = senderClient(keys);
const retryAt = new Map<number, number>();

async function sweep(): Promise<void> {
  const count = (await client.count()).result;
  // One at a time: every transaction uses the same account's sequence number.
  for (let id = 1; id <= count; id++) {
    if ((retryAt.get(id) ?? 0) > Date.now()) continue;
    try {
      const result = await checkLicence(id, client, keys);
      if (result?.action) console.log(`#${id} ${result.action} ${result.txHash}`);
    } catch (error) {
      retryAt.set(id, Date.now() + COOL_DOWN_MS);
      console.error(`#${id} failed:`, error instanceof Error ? error.message : error);
    }
  }
}

console.log('Watching licences.');
do {
  await sweep().catch((error: unknown) => console.error('Sweep failed:', error));
  if (process.argv.includes('--once')) process.exit(0);
  await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
} while (true);
