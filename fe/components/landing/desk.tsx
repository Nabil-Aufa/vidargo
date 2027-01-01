'use client';

import { useRef } from 'react';

import { appUrl } from '@/lib/site';

import scene from './scenes/desk.svg';
import { ease, useScroll } from './use-scroll';

// The drawing and the screen in it, as scenes.mjs draws them.
const [WIDTH, HEIGHT] = [1800, 1160];
const SCREEN = { x: 520, y: 176, width: 760, height: 470 };

/** The page turns out to be on a computer: the camera backs away from its screen. */
export function Desk() {
  const story = useRef<HTMLElement>(null);
  const world = useRef<HTMLDivElement>(null);

  useScroll(story, (progress) => {
    const box = world.current!;
    const { clientWidth, clientHeight } = box.parentElement!;
    // The room fills the window, but the computer always stays whole.
    const size = Math.min(clientWidth / 940, Math.max(clientWidth / WIDTH, clientHeight / HEIGHT));
    const close = Math.max(clientWidth / (SCREEN.width * size), clientHeight / (SCREEN.height * size)) * 1.05;
    const away = ease(progress, 0.04, 0.86);
    const drop = (HEIGHT / 2 - SCREEN.y - SCREEN.height / 2) * size * (1 - away);
    box.style.setProperty('--size', String(size));
    // On a tall window the words only fit once the whole screen is in view.
    box.style.setProperty('--away', String(ease(away, 0.5, 0.9)));
    box.style.transform = `translate(-50%, calc(-50% + ${drop}px)) scale(${close ** (1 - away)})`;
  });

  return (
    <section ref={story} className="desk">
      <div className="desk-stage">
        <div ref={world} className="desk-world">
          <img src={scene.src} alt="" draggable={false} />
          <div className="desk-screen">
            <h2>
              <span>Next time,</span> <span>start the meter.</span>
            </h2>
            <a href={appUrl('/new')} className="button">
              Create a licence
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
