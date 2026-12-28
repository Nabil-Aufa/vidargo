import { checkLicence, type CheckResult } from './check.ts';
import { senderClient, type ServiceKeys } from './keys.ts';

export interface SweepOptions {
  /** Return true to leave a licence alone this time. */
  skip?(id: number): boolean;
  onResult(result: CheckResult): void;
  onError(id: number, message: string): void;
}

/** Checks every licence once and carries out whatever step is due. */
export async function sweep(keys: ServiceKeys, options: SweepOptions): Promise<void> {
  const client = senderClient(keys);
  const count = (await client.count()).result;
  // One at a time: every transaction uses the same account's sequence number.
  for (let id = 1; id <= count; id++) {
    if (options.skip?.(id)) continue;
    try {
      const result = await checkLicence(id, client, keys);
      if (result) options.onResult(result);
    } catch (error) {
      options.onError(id, error instanceof Error ? error.message : String(error));
    }
  }
}
