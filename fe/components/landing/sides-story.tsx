'use client';

import type { StaticImageData } from 'next/image';
import { useRef } from 'react';

import billboard from './scenes/billboard.svg';
import calendar from './scenes/calendar.svg';
import filming from './scenes/filming.svg';
import playing from './scenes/playing.svg';
import safe from './scenes/safe.svg';
import shop from './scenes/shop.svg';
import { ease, mix, useScroll } from './use-scroll';

interface Side {
  who: 'creators' | 'brands';
  /** When the words come in, as a part of the whole scroll. */
  starts: number;
  points: string[];
  pictures: { image: StaticImageData; alt: string }[];
}
const SIDES: Side[] = [
  {
    who: 'creators',
    starts: 0,
    points: ['Late days pay you', 'No invoices to chase', 'The money is there from day one'],
    pictures: [
      { image: filming, alt: 'A creator filming herself with a phone' },
      { image: playing, alt: 'Coins flying out of a video on a phone' },
      { image: calendar, alt: 'A calendar with coins on the late days' },
    ],
  },
  {
    who: 'brands',
    starts: 0.5,
    points: ['Know the price of late upfront', 'Never more than the deposit', 'Take it down, get the rest back'],
    pictures: [
      { image: billboard, alt: 'The video on a billboard above the street' },
      { image: shop, alt: 'The video on a screen in a shop window' },
      { image: safe, alt: 'A deposit in a safe, with coins coming back' },
    ],
  },
];

/** Scrolling down moves this section sideways: first the creators, then the brands. */
export function SidesStory() {
  const story = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useScroll(story, (progress) => {
    // The last screen of scrolling belongs to the section that slides over this one.
    const { offsetHeight } = story.current!;
    const moving = Math.min(1, (progress * (offsetHeight - innerHeight)) / (offsetHeight - 2 * innerHeight));
    const strip = track.current!;
    const brands = (strip.lastElementChild as HTMLElement).offsetLeft;
    // It waits at the words of each side, so they can be read.
    const x = moving < 0.5 ? ease(moving, 0.16, 0.5) * brands : mix(brands, strip.scrollWidth - innerWidth, ease(moving, 0.68, 1));
    strip.style.transform = `translate3d(${-x}px, 0, 0)`;
    for (const item of strip.querySelectorAll<HTMLElement>('[data-at]')) {
      item.toggleAttribute('data-on', moving >= Number(item.dataset.at));
    }
    for (const picture of strip.querySelectorAll<HTMLElement>('.frame')) {
      const { left, width } = picture.getBoundingClientRect();
      picture.style.setProperty('--slide', mix(-1, 1, Math.min(1, Math.max(0, (left + width) / (innerWidth + width)))).toFixed(3));
    }
  });

  return (
    <section ref={story} id="sides" className="sides">
      <div className="sides-stage">
        <div ref={track} className="aisle">
          {SIDES.map(({ who, starts, points, pictures }) => (
            <div key={who} className="party" data-who={who}>
              <div className="party-words">
                <h2 data-at={starts - 0.04}>
                  <span>For</span> <span>{who}</span>
                </h2>
                <ul>
                  {points.map((point, i) => (
                    <li key={point} data-at={starts + 0.025 + i * 0.04}>
                      {point.split(' ').map((word, k) => (
                        <span key={k} style={{ '--k': k } as React.CSSProperties}>
                          {word}{' '}
                        </span>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
              {pictures.map(({ image, alt }) => (
                <div key={alt} className="frame">
                  <img src={image.src} alt={alt} loading="lazy" draggable={false} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
