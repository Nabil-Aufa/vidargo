import type { Balance, Client, Licence } from './contract/bindings.ts';
import { contractClient } from './contract/network.ts';

export interface LicenceRecord {
  id: number;
  licence: Licence;
  balance: Balance;
}

export async function readLicence(
  id: number,
  client: Client = contractClient(),
): Promise<LicenceRecord | null> {
  const [licence, balance] = await Promise.all([client.licence({ id }), client.balance({ id })]);
  if (licence.result.isErr() || balance.result.isErr()) return null;
  return { id, licence: licence.result.unwrap(), balance: balance.result.unwrap() };
}

/** Newest first. */
export async function readLicences(
  limit = 50,
  client: Client = contractClient(),
): Promise<LicenceRecord[]> {
  const count = (await client.count()).result;
  const ids = Array.from({ length: Math.min(count, limit) }, (_, i) => count - i);
  const records = await Promise.all(ids.map((id) => readLicence(id, client)));
  return records.filter((record) => record !== null);
}

/** The platform's cut in hundredths of a percent, as set in the contract. */
export async function readFeeBps(client: Client = contractClient()): Promise<number> {
  return (await client.config()).result.fee_bps;
}
