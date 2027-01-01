'use client';

import { useEffect, useRef, useState } from 'react';

import { drawShape } from './shapes';
import { ease, mix, useScroll } from './use-scroll';

const STEPS = [
  { title: 'The brand locks the money', text: 'Your fee and a deposit, held on Stellar before the video runs.' },
  { title: 'Your fee flows in', text: 'A little every second. Take it out any time.' },
  { title: 'Time is up', text: 'Still online? Now the deposit pays you.' },
  { title: 'The money splits', text: 'You get what you earned. The brand gets the rest.' },
];

/** The floor and the lines behind the object. Empty is the page's own color. */
const FLOORS = [[], ['#c8f031', '#9cb92a'], ['#c81e27', '#ff7f78'], []];

/** One object that becomes the next with every step. */
export function HowStory() {
  const story = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const place = useRef({ at: 0, lean: 0 });
  const [step, setStep] = useState(0);

  function draw() {
    const ctx = canvas.current!.getContext('2d', { alpha: false })!;
    const { width, height } = ctx.canvas;
    const { at, lean } = place.current;
    const from = Math.min(STEPS.length - 2, Math.floor(at));
    const shape = from + ease(at - from, 0.2, 0.8);
    const tall = width < height;
    // The object changes sides, so it never covers the words.
    const side = mix(from % 2 ? -1 : 1, from % 2 ? 1 : -1, ease(at - from, 0.2, 0.8));
    const size = tall ? width * 0.68 : Math.min(height * 0.72, width * 0.42);
    const [x, y] = [tall ? width / 2 : width * (0.5 + side * 0.22), height * (tall ? 0.33 : 0.5)];
    // The next color spreads from the object with the scroll, so no mixed colors show up on the way.
    const page = getComputedStyle(ctx.canvas);
    const spread = ease(at - from, 0.3, 0.62);
    ctx.fillStyle = FLOORS[from]![0] ?? page.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = FLOORS[from + 1]![0] ?? page.backgroundColor;
    ctx.beginPath();
    ctx.arc(x, y, spread * Math.hypot(width, height), 0, Math.PI * 2);
    ctx.fill();
    drawShape(ctx, shape, size, x, y, lean, FLOORS[spread > 0.3 ? from + 1 : from]![1] ?? page.color);
  }

  useScroll(story, (progress) => {
    place.current.at = progress * (STEPS.length - 1);
    setStep(Math.round(place.current.at));
    draw();
  });

  useEffect(() => {
    function resize() {
      const ratio = Math.min(devicePixelRatio, 1.75);
      const box = canvas.current!;
      const [width, height] = [Math.round(box.clientWidth * ratio), Math.round(box.clientHeight * ratio)];
      // A phone resizes the window whenever its address bar moves.
      if (width === box.width && height === box.height) return;
      box.width = width;
      box.height = height;
      draw();
    }
    resize();
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    addEventListener('resize', resize);
    return () => {
      theme.disconnect();
      removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section
      ref={story}
      id="how"
      className="how"
      data-step={step}
      aria-label="How it works"
      onPointerMove={({ pointerType, clientX }) => {
        if (pointerType !== 'mouse') return;
        place.current.lean = (clientX / innerWidth - 0.5) * 0.4;
        requestAnimationFrame(draw);
      }}
    >
      <div className="how-stage">
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <ol>
        {STEPS.map(({ title, text }, i) => (
          <li key={title} data-on={i === step || undefined}>
            <span className="how-number" aria-hidden="true">
              {i + 1}
            </span>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
