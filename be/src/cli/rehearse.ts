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

const [creator, brand, mediator, operator] = await Promise.all([
  account(),
  account(),
  account(),
  account(),
]);
const deployment = await Client.deploy(
  { config: contractConfig(Asset.native().contractId(NETWORK.passphrase), operator.publicKey) },
  {
    ...operator,
    wasmHash: WASM_HASH,
    networkPassphrase: NETWORK.passphrase,
    rpcUrl: NETWORK.rpcUrl,
  },
);
const contractId = (await deployment.signAndSend()).result.options.contractId;
console.log(`Contract ${NETWORK.explorer}/contract/${contractId}`);

const as = {
  creator: contractClient(creator, contractId),
  brand: contractClient(brand, contractId),
  mediator: contractClient(mediator, contractId),
  operator: contractClient(operator, contractId),
};

type Step = { signAndSend(): Promise<{ result: any; sendTransactionResponse?: { hash: string } }> };

async function run(label: string, step: Promise<Step>): Promise<any> {
  const sent = await (await step).signAndSend();
  if (sent.result.isErr()) throw new Error(`${label}: ${sent.result.unwrapErr().message}`);
  console.log(`  ${label}  ${NETWORK.explorer}/tx/${sent.sendTransactionResponse?.hash}`);
  return sent.result.unwrap();
}

/** Resolves once the ledger clock is past `time`. */
async function ledgerPast(time: bigint): Promise<void> {
  const wait = Number(time) * 1000 - Date.now() + 7_000;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}

async function start(title: string, video: string, platforms: number): Promise<number> {
  console.log(`\n${title}`);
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
  const id = await run('offer', as.creator.offer({ creator: creator.publicKey, terms }));
  await run('fund', as.brand.fund({ id, brand: brand.publicKey, video_id: video }));
  await run('start', as.creator.start({ id }));
  return id;
}

async function record(id: number) {
  const found = await readLicence(id, as.operator);
  if (!found) throw new Error(`Licence ${id} is missing`);
  return found;
}

async function showSplit(id: number): Promise<void> {
  const { licence, balance } = await record(id);
  const toCreator = Number(licence.withdrawn) / Number(XLM);
  const toBrand = Number(licence.terms.deposit - balance.overtime - balance.penalty) / Number(XLM);
  console.log(`  split  ${toCreator} to the creator before the 1% cut, ${toBrand} back to the brand`);
}

async function settleWhenDue(id: number): Promise<void> {
  const { settles_at: settlesAt } = (await record(id)).balance;
  if (settlesAt == null) throw new Error('The meter is still running');
  await ledgerPast(settlesAt);
  await run('settle', as.operator.settle({ id }));
  await showSplit(id);
}

{
  const id = await start('Brand reports late, creator accepts', '', PLATFORM.meta);
  await ledgerPast((await record(id)).licence.ends_at);
  await run('withdraw', as.creator.withdraw({ id }));
  await run('report down', as.brand.report_down({ id }));
  await settleWhenDue(id);
}

{
  const id = await start('Brand reports falsely, mediator restarts the meter', '', PLATFORM.tiktok);
  await run('report down', as.brand.report_down({ id }));
  const evidence = 'https://example.org/still-running';
  await run('contest', as.creator.contest({ id, evidence }));
  await run('resolve', as.mediator.resolve({ id, still_in_use: true, penalty: 5n * XLM }));
  await run('report down again', as.brand.report_down({ id }));
  await settleWhenDue(id);
}

const { RECLAIM_ORG_SECRET, YOUTUBE_API_KEY } = process.env;
if (!RECLAIM_ORG_SECRET || !YOUTUBE_API_KEY) {
  console.log('\nYouTube scenarios skipped: RECLAIM_ORG_SECRET or YOUTUBE_API_KEY is not set.');
  process.exit(0);
}
const keys = { reclaimOrgSecret: RECLAIM_ORG_SECRET, youtubeApiKey: YOUTUBE_API_KEY };

async function check(id: number): Promise<void> {
  const result = await checkLicence(id, as.operator, keys);
  if (!result?.action) throw new Error('Expected the check to act');
  console.log(`  ${result.action}  ${NETWORK.explorer}/tx/${result.txHash}`);
}

{
  const id = await start('YouTube removed the video, a proof stops the meter', GONE_VIDEO, PLATFORM.youtube);
  await check(id);
  await settleWhenDue(id);
}

{
  const id = await start('Brand reports down, a proof shows it is up', LIVE_VIDEO, PLATFORM.youtube);
  await run('report down', as.brand.report_down({ id }));
  await check(id);
  if ((await record(id)).licence.closed_at != null) throw new Error('The meter did not restart');
  console.log('  the meter is running again');
}
process.exit(0);
