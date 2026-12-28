import { Art, type ArtName } from '@/components/art';
import { Footer } from '@/components/footer';
import { ThemeToggle } from '@/components/theme-toggle';
import { TryMeter } from '@/components/try-meter';
import { appUrl, SITE_NAME } from '@/lib/site';

const STEPS: { art: ArtName; title: string; text: string }[] = [
  {
    art: 'funded',
    title: 'Agree and lock',
    text: 'You set the fee, the term and the overtime rate. The brand locks the fee and a deposit in USDC. You confirm the upload, and the term starts.',
  },
  {
    art: 'term',
    title: 'The term ends',
    text: 'Your fee has streamed to you. If the video is still up, overtime starts draining the deposit. Nobody has to send an invoice.',
  },
  {
    art: 'contest',
    title: 'The video comes down',
    text: 'On YouTube, a signed proof that it is gone stops the meter. On Meta and TikTok the brand reports it, and you can contest.',
  },
  {
    art: 'settled',
    title: 'The money splits',
    text: 'You get the overtime and the brand gets the rest. If the video comes back first, the meter restarts as if it never stopped.',
  },
];

export default function Landing() {
  return (
    <>
      <header className="wrap top">
        <span className="wordmark">{SITE_NAME}</span>
        <div className="top-end">
          <ThemeToggle />
          <a href={appUrl()} className="button small">
            Open the app
          </a>
        </div>
      </header>
      <main className="wrap landing">
        <section className="intro">
          <div>
            <h1>
              Your video is still up. <br />
              So is the meter.
            </h1>
            <p className="lead">
              License a video to a brand for a fixed term. If it stays up longer, a deposit they
              locked on day one pays you by the second until it comes down.
            </p>
            <a href={appUrl('/new')} className="button">
              Create a licence
            </a>
          </div>
          <TryMeter />
        </section>
        <section>
          <h2>Like returning a rental car late</h2>
          <ol className="how">
            {STEPS.map(({ art, title, text }) => (
              <li key={title}>
                <Art name={art} />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
