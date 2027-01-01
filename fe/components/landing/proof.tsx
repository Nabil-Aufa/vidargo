import { CONTRACT_ID, NETWORK } from 'be/contract/deployment';

import { Stellar } from './stellar';

const Logo = () => (
  <svg className="youtube" viewBox="0 0 180 126" aria-hidden="true">
    <rect width="180" height="126" rx="34" fill="#f03" />
    <path d="M72 36v54l47-27z" fill="#fff" />
  </svg>
);

/** What YouTube says decides, in three cards that land on top of each other. */
export function Proof() {
  return (
    <section id="proof" className="proof">
      <h2>
        <span>
          <Logo />
          YouTube
        </span>{' '}
        <span>settles it.</span>
      </h2>
      <ol>
        <li>
          <div>
            <h3>YouTube answers</h3>
            <p>Is the video still up?</p>
          </div>
          <div className="player" aria-hidden="true">
            <Logo />
            <b>Video unavailable</b>
            <i />
          </div>
        </li>
        <li>
          <div>
            <h3>Stellar checks it</h3>
            <p>A smart contract reads the signed answer.</p>
          </div>
          <div className="seal" aria-hidden="true">
            <svg viewBox="-60 -60 120 120">
              <path
                d={`M${Array.from({ length: 32 }, (_, i) => {
                  const [a, r] = [(i * Math.PI) / 16, i % 2 ? 46 : 55];
                  return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
                }).join('L')}Z`}
              />
            </svg>
            <Stellar />
          </div>
        </li>
        <li>
          <div>
            <h3>The meter stops</h3>
            <p>Not one second more.</p>
          </div>
          <div className="stop" aria-hidden="true">
            <i />
            <i />
          </div>
        </li>
      </ol>
      <p className="proof-note">
        On Facebook, Instagram and TikTok the brand says when it is down, and you can object.{' '}
        <a href={`${NETWORK.explorer}/contract/${CONTRACT_ID}`}>See the contract</a>
      </p>
    </section>
  );
}
