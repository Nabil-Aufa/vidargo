'use client';

import dynamic from 'next/dynamic';
import type { PointerEvent } from 'react';

const layers = (html: string) =>
  function Layers() {
    return <div className="layers" dangerouslySetInnerHTML={{ __html: html }} />;
  };

// Each drawing is its own small download.
const DRAWINGS = {
  offer: dynamic(() => import('./art/offer').then((m) => layers(m.default))),
  funded: dynamic(() => import('./art/funded').then((m) => layers(m.default))),
  term: dynamic(() => import('./art/term').then((m) => layers(m.default))),
  overtime: dynamic(() => import('./art/overtime').then((m) => layers(m.default))),
  contest: dynamic(() => import('./art/contest').then((m) => layers(m.default))),
  dispute: dynamic(() => import('./art/dispute').then((m) => layers(m.default))),
  settled: dynamic(() => import('./art/settled').then((m) => layers(m.default))),
  logo: dynamic(() => import('./art/logo').then((m) => layers(m.default))),
};

export type ArtName = keyof typeof DRAWINGS;

/** Changes the reel's speed without making it jump. Other drawings have no disc. */
function spin(art: HTMLElement, rate: number) {
  for (const animation of art.querySelector('.disc')?.getAnimations() ?? []) {
    animation.updatePlaybackRate(rate);
  }
}

/** Decorative: the status next to it says the same thing in words. */
export function Art({ name }: { name: ArtName }) {
  const Drawing = DRAWINGS[name];

  function poke({ currentTarget: art }: PointerEvent<HTMLElement>) {
    // Hovering may have played the same animation, so clear it to play it again.
    art.classList.remove('poke');
    art.classList.add('still');
    void art.offsetWidth;
    art.classList.replace('still', 'poke');
    spin(art, 9);
    setTimeout(() => {
      art.classList.remove('poke');
      spin(art, art.matches(':hover') ? 3 : 1);
    }, 700);
  }

  return (
    <div
      className="art"
      data-art={name}
      aria-hidden="true"
      onPointerEnter={(event) => event.pointerType === 'mouse' && spin(event.currentTarget, 3)}
      onPointerLeave={(event) => spin(event.currentTarget, 1)}
      onPointerDown={poke}
    >
      <Drawing />
    </div>
  );
}
