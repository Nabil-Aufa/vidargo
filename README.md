# Vidargo

**License your video to a brand. If it stays up after the term, the meter keeps running.**

**Live app: https://vidargo.vercel.app**

**Demo video, 2 minutes: https://youtu.be/KXdEOnfoEmk**

[![Vidargo landing page: Still up? Still paying.](docs/images/landing.png)](https://vidargo.vercel.app)

The name joins *video* and *argo*, the Indonesian word for a taxi meter.

Built solo for Stellar Hacks: Full Orbit. Runs on Stellar testnet with Circle's testnet USDC. Not audited.

## The problem

Brands pay creators for the right to run a video for a fixed time, often 30 days. When the time is up, the video often stays online. The creator has to notice it, send an invoice and hope. The brand has little reason to hurry.

**It happens to real creators.** In August 2025 the CEO of a US influencer agency told Digiday, anonymously, about a swimsuit brand that bought one week of paid usage and kept using an influencer's image after that week. The brand offered a longer contract "rather than pay for the additional usage". The agency finished the contract and will not work with the brand again. ([Digiday](https://digiday.com/marketing/some-brands-will-continue-to-take-liberties-confessions-of-an-influencer-marketer-on-brands-misusing-creator-content/))

A creator who posts as @momiugc wrote in August 2026 that she "found her face in an ad a year after usage rights expired". She now runs an app where creators warn each other about such brands. ([X post](https://x.com/momiugc/status/2087282915218510111))

**Extra time has a price.** The same creator says a brand offered her $1,000 to extend usage by three months. ([X post](https://x.com/momiugc/status/2090095267580162074))

**Unpermitted use is common.** In a survey by MASV and Dynata, 47% of creators whose content was used by brands said it was used without permission. That is a wider problem than an expired term, and MASV sells software to video teams. ([MASV](https://masv.io/whitepaper/ugc-report))

Vidargo makes lateness cost money by default, like returning a rental car late.

**Who it is for:** creators who sell short videos to brands, and the small agencies that manage them.

**Business model:** 1% of what the creator receives, already enforced by the contract. Later, a subscription for agencies that manage many licences.

**Not proven yet:** I have not interviewed any creators or brands. The sources above show that the problem exists, not that people will pay for this solution.

## How it works

1. The creator sets a fee, a term, an overtime rate and a deposit.
2. The brand locks the fee and the deposit in USDC, and names the upload on its YouTube channel.
3. The creator confirms the upload. The term starts and the fee streams to the creator.
4. After the term, overtime drains the deposit every second until the video comes down or the deposit is used up.
5. The meter stops in one of two ways:
   - **By proof**, for YouTube-only licences. Anyone can submit a signed proof that YouTube no longer shows the video. No permission from the brand or creator is needed.
   - **By report**, for licences that include Facebook, Instagram or TikTok. The brand reports the video down.
6. A contest window follows (“Time to object” in the app): 3, 7 or 14 days, chosen by the creator and shown to the brand before it pays. A test licence counts every time limit in minutes instead. If a proof shows the video is up again, the meter restarts as if it never stopped. The creator can also ask the agreed mediator to rule.
7. Anyone can settle. The creator gets fee, overtime and any penalty. The brand gets the rest of the deposit.

If the mediator stays silent past their deadline, the closing stands, so money cannot get stuck.

## Why it needs Stellar

- The deposit sits in a contract that neither side controls, and the creator can withdraw earned money at any time.
- The contract itself checks the proof: it verifies the attestor's signature on-chain with `secp256k1_recover` and only accepts an answer from YouTube's official Data API about this exact video.
- USDC on Stellar makes a licence of a few dollars worth doing.

## How to run

You need Node 22.19 or newer and pnpm 10.

```sh
git clone https://github.com/Nabil-Aufa/vidargo.git
cd vidargo
pnpm install
pnpm dev
```

Open http://localhost:3000. Browsing licences needs no keys. To sign, use a Stellar wallet set to testnet, such as Varial (formerly Freighter). A brand also needs [testnet USDC](https://faucet.circle.com) and a USDC trustline.

### Turn on automatic proofs

Copy `be/.env.example` to `be/.env` and fill in:

| Variable | What it is |
|---|---|
| `RECLAIM_ORG_SECRET` | Reclaim organization key that signs proof requests |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key |
| `SENDER_SECRET_KEY` | Any funded testnet account. It pays network fees and has no special rights |

`pnpm dev` then also starts a watcher that checks every licence once a minute. Without the keys the watcher switches itself off, and "Check YouTube now" says why.

### Host it on Vercel

Set the project's root directory to `fe` and add the three variables above, plus:

| Variable | Value |
|---|---|
| `CRON_SECRET` | Any long random text. It protects the daily sweep |
| `NODE_OPTIONS` | `--experimental-require-module --experimental-detect-module`. Vercel turns these off, and the Reclaim SDK needs them |

Vercel's free plan runs the sweep once a day. Between sweeps, a licence is also checked whenever someone opens its page, and anyone can press "Check YouTube now", which never moves the deposit, or "Split the money" once it is due.

### See it work without a wallet

```sh
pnpm rehearse
```

This deploys a fresh copy of the contract to testnet and plays whole licences with throwaway accounts, in under two minutes. It uses XLM instead of USDC, and seconds instead of days. Without keys it runs the two report scenarios. With keys it adds the two proof scenarios.

To open those licences in the app, start it with `NEXT_PUBLIC_CONTRACT_ID=<the printed contract> pnpm dev`. Amounts will say USDC, but that copy holds XLM.

The landing page is `/` and the app is `/app`. To give the app its own address, build with `NEXT_PUBLIC_APP_ORIGIN=https://<app address>`; old `/new` and `/licence/<id>` links then redirect there.

### Tests

```sh
pnpm test                 # proof handling, decisions, meter maths
cd sc && cargo test       # the contract
```

## On testnet

| What | Where |
|---|---|
| App | https://vidargo.vercel.app |
| Contract | [`CB3NIGFA…F6SZZ3`](https://stellar.expert/explorer/testnet/contract/CB3NIGFAUMMJZGCQTLUA55JYP4O4M2O5NVSB3SCQGBXRLH6OVSF6SZZ3) |
| Deployment details and the first USDC licences | [docs/deployments.md](docs/deployments.md) |
| Real transactions for four full scenarios | [docs/rehearsal.md](docs/rehearsal.md) |

## What is in the repo

| Folder | What it does |
|---|---|
| `sc/` | The Soroban contract in Rust, its tests, and the deploy scripts |
| `be/` | Reads YouTube, makes Reclaim proofs, watches licences |
| `fe/` | The Next.js app |

## Limits, honestly

- **One upload per licence.** The proof is about the video ID the brand registered. If the brand uploads a second copy elsewhere, the creator must find it and ask the mediator for a penalty.
- **The creator confirms the content.** Nothing checks automatically that the registered upload is the creator's video.
- **Facebook, Instagram and TikTok are not checked automatically.** They depend on the brand's report and the creator's right to contest.
- **Proofs trust Reclaim's attestor.** One attestor key signs what YouTube answered. If it were dishonest or compromised, a false proof could pass. The contest window exists partly for this.
- **The deposit is the ceiling.** Overtime and penalties can never exceed it.
- **Settling is final.** If the video comes back during the contest window, or later but before the money is split, a proof restarts the meter. After the split nothing on this licence can change, so a video that returns then needs a new licence or a claim outside the app.
- **The meter stops when the proof or the report arrives, not when the video goes down.** Until someone opens the licence or the daily sweep runs, overtime keeps counting. The brand can stop it at once by reporting. A video that comes back costs the creator nothing, because overtime always counts from the end of the term.
- **The contract does not look at YouTube when it splits the money.** The app and the daily sweep check first. Someone who calls `settle` directly can skip that check once the contest window is over.
- **The mediator has real power.** The creator names them, and the contract only checks that the three addresses differ. A mediator who works with the creator could award the whole deposit as a penalty right after the term starts, and the brand cannot appeal. The app therefore makes the brand enter the address both sides agreed on before it can pay. A later contract should take the mediator's address from both sides.
- **Closing early shortens the watch after the term.** The contest window counts from the closing, not from the end of the term. A brand that closes early gives up that much paid time, and the creator can still contest until the term ends.
- **The contract accepts harsher terms than the app.** Someone calling it directly can publish an offer with time limits of up to 60 days or overtime by the second. The app refuses to fund those.
- **After the deposit is used up, nothing more is charged.** A video that stays online past that point costs the brand nothing on this licence.
- **Private counts as down.** So does deleted. An unlisted video counts as up.
- **The free Reclaim plan allows 100 proofs a month.** The watcher reads YouTube directly first and only makes a proof when it would change something. A brand that keeps reporting a live video as down could still use them up, because undoing each false report takes one proof. The creator can then contest through the mediator.
- **The sweep reads licences one by one.** That is fine for hundreds, not for many thousands.
- **Testnet only.** Mainnet would need an audit first.

## Licence

AGPL-3.0, because `@reclaimprotocol/zk-fetch` uses it. The app uses YouTube API Services: see the [YouTube Terms of Service](https://www.youtube.com/t/terms) and the [Google Privacy Policy](https://policies.google.com/privacy).
