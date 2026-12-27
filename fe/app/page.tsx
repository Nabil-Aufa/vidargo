import Link from 'next/link';

import { LicenceList } from '@/components/licence-list';
import { TryMeter } from '@/components/try-meter';

export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <h1>Your video is still up. So is the meter.</h1>
          <p>
            License a video to a brand for a fixed term. If it stays up longer, a deposit they
            locked on day one pays you by the second until it comes down.
          </p>
          <Link href="/new" className="button">
            Create a licence
          </Link>
        </div>
        <TryMeter />
      </section>

      <section className="how">
        <h2>Like returning a rental car late</h2>
        <ol>
          <li>
            <h3>Agree and lock</h3>
            <p>
              You set the fee, the term and the overtime rate. The brand locks the fee and a deposit
              in USDC. You confirm the upload is yours, and the term starts.
            </p>
          </li>
          <li>
            <h3>The term ends</h3>
            <p>
              Your fee has streamed to you. If the video is still up, overtime starts draining the
              deposit. Nobody has to send an invoice.
            </p>
          </li>
          <li>
            <h3>The video comes down</h3>
            <p>
              On YouTube, a signed proof that the video is gone stops the meter. On Meta and TikTok
              the brand reports it, and you can contest.
            </p>
          </li>
          <li>
            <h3>The money splits</h3>
            <p>
              After the contest window you get the overtime and the brand gets the rest. If the video
              comes back before then, a proof restarts the meter as if it never stopped.
            </p>
          </li>
        </ol>
      </section>

      <section id="licences">
        <h2>Licences on testnet</h2>
        <LicenceList />
      </section>
    </>
  );
}
