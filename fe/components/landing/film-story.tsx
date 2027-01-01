'use client';

import { feeEarned, overtimeOwed, type MeterTerms } from 'be/meter';
import { useEffect, useRef, useState } from 'react';

import { usdc } from '@/lib/format';

import { Chip } from '../chip';
import { Money } from '../money';
import { createFilm, LAST_DAY, TERM_DAYS, type Film } from './film';
import flipbook from './scenes/flipbook.svg';
import { useScroll } from './use-scroll';

const DAY = 86_400;
const USDC = 10_000_000n;
const TERMS: MeterTerms = {
  fee: 100n * USDC,
  deposit: 50n * USDC,
  overtime_rate: 5n * USDC,
  period_secs: BigInt(DAY),
  term_secs: BigInt(TERM_DAYS * DAY),
};
/** The meter on the page moves every three hours of the story. */
const PER_DAY = 8;
// The roll comes in first, and the camera pulls back last.
const [INTRO, OUTRO] = [0.07, 0.86];

const STAGES = {
  term: { title: ['Roll it.', 'Every frame is a day.'], key: 'term', label: 'In term', icon: 'play' },
  late: { title: ['Time is up.', 'It is still online.'], key: 'overtime', label: 'Overtime', icon: 'warning' },
  down: { title: ['Taken down.', 'The meter stops.'], key: 'settled', label: 'Meter stopped', icon: 'check-circle' },
} as const;

/**
 * Scrolling runs the film, the camera and the meter together. The amounts come
 * from the contract's own formula on example terms.
 */
export function FilmStory() {
  const story = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<Film>(null);
  const progress = useRef(0);
  const [day, setDay] = useState(0);

  function draw() {
    const p = progress.current;
    const at = p < INTRO ? p / INTRO - 1 : p > OUTRO ? LAST_DAY + ((p - OUTRO) / (1 - OUTRO)) * 3.2 : ((p - INTRO) / (OUTRO - INTRO)) * LAST_DAY;
    // The edge of the film is white wherever the floor is dark.
    const light = at < TERM_DAYS && getComputedStyle(canvas.current!).color === 'rgb(11, 12, 10)';
    film.current?.draw(at, light ? [0.043, 0.047, 0.039] : [1, 1, 1]);
    setDay(Math.round(Math.min(LAST_DAY, Math.max(0, at)) * PER_DAY) / PER_DAY);
  }

  useScroll(story, (p) => {
    progress.current = p;
    draw();
  });

  useEffect(() => {
    const image = new Image();
    function resize() {
      film.current?.resize();
      draw();
    }
    // The pictures are only fetched when the film is about to be seen.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        image.src = flipbook.src;
      },
      { rootMargin: '100%' },
    );
    near.observe(story.current!);
    image.onload = () => {
      film.current = createFilm(canvas.current!, image);
      resize();
    };
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    addEventListener('resize', resize);
    return () => {
      near.disconnect();
      theme.disconnect();
      image.onload = null;
      removeEventListener('resize', resize);
    };
  }, []);

  const elapsed = BigInt(Math.round(day * DAY));
  const stage = day >= LAST_DAY ? 'down' : day >= TERM_DAYS ? 'late' : 'term';
  const { title, ...chip } = STAGES[stage];

  return (
    <section ref={story} id="meter" className="story" data-stage={stage}>
      <div className="story-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="story-head">
          <Chip stage={chip} />
          <h2 key={stage}>
            <span>{title[0]}</span> <span>{title[1]}</span>
          </h2>
        </div>
        <p className="story-day">
          Day <strong>{Math.floor(day)}</strong>
        </p>
        <div className="story-meter">
          <p>{stage === 'term' ? 'Fee earned' : 'Extra, from the deposit'}</p>
          <Money value={usdc(stage === 'term' ? feeEarned(TERMS, elapsed) : overtimeOwed(TERMS, elapsed - TERMS.term_secs))} />
          <small>Example: 100 USDC for 30 days, 50 deposit, 5 a day when late.</small>
        </div>
      </div>
    </section>
  );
}
