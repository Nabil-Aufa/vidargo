/**
 * Plays whole licences on Stellar testnet with throwaway accounts, using the
 * same contract code as the product but XLM as the token, so no faucet USDC is
 * needed. Durations are seconds instead of days.
 *
 * Usage: pnpm rehearse
 * The two YouTube scenarios run only when the keys in .env are set.
 */
import { Asset, Keypair } from '@stellar/stellar-sdk';
import { basicNodeSigner } from '@stellar/stellar-sdk/contract';

import { checkLicence } from '../check.ts';
import { Client, type Terms } from '../contract/bindings.ts';
import { contractConfig } from '../contract/config.ts';
import { contractClient, NETWORK, WASM_HASH, type Signer } from '../contract/network.ts';
import { PLATFORM } from '../decide.ts';
import { readLicence } from '../licences.ts';
import type { ProverKeys } from '../prover.ts';
import { sendWithRetry, type Sendable } from '../send.ts';

const XLM = 10_000_000n;
const LIVE_VIDEO = 'jNQXAC9IVRw';
const GONE_VIDEO = '6SJNVb0GnPI';

async function account(): Promise<Signer> {
  const keypair = Keypair.random();
  const funded = await fetch(`https://friendbot.stellar.org?addr=${keypair.publicKey()}`);
  if (!funded.ok) throw new Error(`Friendbot answered ${funded.status}`);
  const { signTransaction } = basicNodeSigner(keypair, NETWORK.passphrase);
  return { publicKey: keypair.publicKey(), signTransaction };
}

const token = Asset.native().contractId(NETWORK.passphrase);
const operator = await account();
const deployment = await Client.deploy(
  { config: contractConfig(token, operator.publicKey) },
  {
    ...operator,
    wasmHash: WASM_HASH,
    networkPassphrase: NETWORK.passphrase,
    rpcUrl: NETWORK.rpcUrl,
  },
);
const contractId = (await deployment.signAndSend()).result.options.contractId;
console.log(`Contract ${NETWORK.explorer}/contract/${contractId}`);

type Parties = Record<'creator' | 'brand' | 'mediator' | 'visitor', Signer>;

/** One licence with its own four accounts, so scenarios can run side by side. */
class Scenario {
  readonly log: string[];
  readonly #parties: Parties;
  #id = 0;

  constructor(title: string, parties: Parties) {
    this.log = [`\n${title}`];
    this.#parties = parties;
  }

  static async start(title: string, platforms: number, video = ''): Promise<Scenario> {
    const [creator, brand, mediator, visitor] = await Promise.all([
      account(),
      account(),
      account(),
      account(),
    ]);
    const scenario = new Scenario(title, { creator, brand, mediator, visitor });
    const terms: Terms = {
      title,
      platforms,
      fee: 100n * XLM,
      deposit: 50n * XLM,
      overtime_rate: 5n * XLM,
      period_secs: 10n,
      term_secs: 15n,
      challenge_secs: 20n,
      mediation_secs: 60n,
      mediator: mediator.publicKey,
    };
    const id = await scenario.run('offer', () =>
      scenario.as('creator').offer({ creator: creator.publicKey, terms }),
    );
    scenario.#id = id;
    const funding = { id, brand: brand.publicKey, video_id: video };
    await scenario.run('fund', () => scenario.as('brand').fund(funding));
    await scenario.run('start', () => scenario.as('creator').start({ id }));
    return scenario;
  }

  get id(): number {
    return this.#id;
  }

  as(party: keyof Parties): Client {
    return contractClient(this.#parties[party], contractId);
  }

  async run<T>(label: string, build: () => Promise<Sendable<T>>): Promise<T> {
    const { value, txHash } = await sendWithRetry(build);
    this.note(label, txHash);
    return value;
  }

  note(label: string, txHash: string | null | undefined): void {
    this.log.push(`  ${label}  ${NETWORK.explorer}/tx/${txHash}`);
  }

  async record() {
    const found = await readLicence(this.#id, this.as('visitor'));
    if (!found) throw new Error(`Licence ${this.#id} is missing`);
    return found;
  }

  /** Lets the service act on this licence, as `pnpm watch` would. */
  async check(keys: ProverKeys): Promise<void> {
    const result = await checkLicence(this.#id, this.as('visitor'), keys);
    if (!result?.action) throw new Error('Expected the check to act');
    this.note(result.action, result.txHash);
  }

  async settleWhenDue(): Promise<void> {
    const { settles_at: settlesAt } = (await this.record()).balance;
    if (settlesAt == null) throw new Error('The meter is still running');
    await ledgerPast(settlesAt);
    await this.run('settle', () => this.as('visitor').settle({ id: this.#id }));
    const { licence, balance } = await this.record();
    const toCreator = Number(licence.withdrawn) / Number(XLM);
    const toBrand =
      Number(licence.terms.deposit - balance.overtime - balance.penalty) / Number(XLM);
    this.log.push(`  split  ${toCreator} to the creator before the 1% cut, ${toBrand} to the brand`);
  }
}

/** Resolves once the ledger clock is past `time`. */
async function ledgerPast(time: bigint): Promise<void> {
  const wait = Number(time) * 1000 - Date.now() + 7_000;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}

async function lateReport(): Promise<Scenario> {
  const s = await Scenario.start('Brand reports late, creator accepts', PLATFORM.meta);
  const { id } = s;
  await ledgerPast((await s.record()).licence.ends_at);
  await s.run('withdraw', () => s.as('creator').withdraw({ id }));
  await s.run('report down', () => s.as('brand').report_down({ id }));
  await s.settleWhenDue();
  return s;
}

async function falseReport(): Promise<Scenario> {
  const title = 'Brand reports falsely, mediator restarts the meter';
  const s = await Scenario.start(title, PLATFORM.tiktok);
  const { id } = s;
  const evidence = 'https://example.org/still-running';
  await s.run('report down', () => s.as('brand').report_down({ id }));
  await s.run('contest', () => s.as('creator').contest({ id, evidence }));
  const ruling = { id, still_in_use: true, penalty: 5n * XLM };
  await s.run('resolve', () => s.as('mediator').resolve(ruling));
  await s.run('report down again', () => s.as('brand').report_down({ id }));
  await s.settleWhenDue();
  return s;
}

async function videoRemoved(keys: ProverKeys): Promise<Scenario> {
  const title = 'YouTube removed the video, a proof stops the meter';
  const s = await Scenario.start(title, PLATFORM.youtube, GONE_VIDEO);
  await s.check(keys);
  await s.settleWhenDue();
  return s;
}

async function videoStillUp(keys: ProverKeys): Promise<Scenario> {
  const title = 'Brand reports down, a proof shows it is up';
  const s = await Scenario.start(title, PLATFORM.youtube, LIVE_VIDEO);
  await s.run('report down', () => s.as('brand').report_down({ id: s.id }));
  await s.check(keys);
  if ((await s.record()).licence.closed_at != null) throw new Error('The meter did not restart');
  s.log.push('  the meter is running again');
  return s;
}

const { RECLAIM_ORG_SECRET, YOUTUBE_API_KEY } = process.env;
const scenarios = [lateReport(), falseReport()];
if (RECLAIM_ORG_SECRET && YOUTUBE_API_KEY) {
  const keys = { reclaimOrgSecret: RECLAIM_ORG_SECRET, youtubeApiKey: YOUTUBE_API_KEY };
  scenarios.push(videoRemoved(keys), videoStillUp(keys));
} else {
  console.log('YouTube scenarios skipped: RECLAIM_ORG_SECRET or YOUTUBE_API_KEY is not set.');
}

const outcomes = await Promise.allSettled(scenarios);
for (const outcome of outcomes) {
  if (outcome.status === 'fulfilled') console.log(outcome.value.log.join('\n'));
  else console.error('\nFAILED', outcome.reason);
}
process.exit(outcomes.every((outcome) => outcome.status === 'fulfilled') ? 0 : 1);
