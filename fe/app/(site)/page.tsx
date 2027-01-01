import 'lenis/dist/lenis.css';
import './landing.css';

import { Footer } from '@/components/footer';
import { Desk } from '@/components/landing/desk';
import { FilmStory } from '@/components/landing/film-story';
import { Floating } from '@/components/landing/floating';
import { HowStory } from '@/components/landing/how-story';
import { Proof } from '@/components/landing/proof';
import { ScrollRail } from '@/components/landing/scroll-rail';
import { SidesStory } from '@/components/landing/sides-story';
import { SiteNav } from '@/components/landing/site-nav';
import { Stellar } from '@/components/landing/stellar';
import { appUrl } from '@/lib/site';

export default function Landing() {
  return (
    <>
      <SiteNav />
      <main className="landing" id="top">
        <Floating>
          <h1>
            <span>Still up?</span> <span>Still paying.</span>
          </h1>
          <p className="lead">License your video to a brand. Every late day pays you.</p>
          <a href={appUrl('/new')} className="button">
            Create a licence
          </a>
          <p className="on-stellar">
            <Stellar /> Paid in USDC on Stellar
          </p>
        </Floating>
        <FilmStory />
        <HowStory />
        <SidesStory />
        <Proof />
        <Desk />
      </main>
      <Footer />
      <ScrollRail />
    </>
  );
}
