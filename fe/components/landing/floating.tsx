'use client';

import type { CSSProperties, PointerEvent, ReactNode } from 'react';

import { Art, type ArtName } from '../art';

/** Where each object hangs, in percent of the scene. A negative depth is behind the words. */
const OBJECTS: [art: ArtName, x: number, y: number, size: number, turn: number, depth: number][] = [
  ['offer', 11, 25, 0.95, -14, -1],
  ['funded', 88, 76, 1.15, 12, 1.5],
  ['term', 86, 26, 1.1, 8, -1.4],
  ['contest', 24, 86, 0.95, -18, 1.1],
  ['settled', 8, 60, 0.6, 16, 1.8],
  ['dispute', 66, 91, 0.72, -10, -0.7],
  ['logo', 92, 50, 0.5, 10, 2.1],
];
/** How close the pointer comes before an object gives way, in pixels. */
const REACH = 260;

/** The drawings hang around the words, give way to the pointer, can be pulled, and fly past as the page scrolls. */
export function Floating({ children }: { children: ReactNode }) {
  function lean({ currentTarget: scene, clientX, clientY, pointerType }: PointerEvent<HTMLElement>) {
    if (pointerType !== 'mouse') return;
    scene.style.setProperty('--px', (clientX / innerWidth - 0.5).toFixed(3));
    scene.style.setProperty('--py', (clientY / innerHeight - 0.5).toFixed(3));
    for (const float of scene.querySelectorAll<HTMLElement>('.float')) {
      const box = float.getBoundingClientRect();
      const [x, y] = [box.x + box.width / 2 - clientX, box.y + box.height / 2 - clientY];
      const away = Math.hypot(x, y) || 1;
      // Right under the pointer it stays, so that it can be caught.
      const push = away < box.width * 0.35 || away > REACH ? 0 : (1 - away / REACH) * 54;
      float.style.setProperty('--dx', `${(x / away) * push}px`);
      float.style.setProperty('--dy', `${(y / away) * push}px`);
    }
  }
  function pull({ currentTarget: float, type, pointerId, pointerType, movementX, movementY }: PointerEvent<HTMLElement>) {
    if (pointerType !== 'mouse') return;
    if (type === 'pointerdown') {
      float.setPointerCapture(pointerId);
      float.dataset.held = '';
    } else if (type !== 'pointermove') {
      delete float.dataset.held;
      float.style.translate = '';
    } else if (float.hasPointerCapture(pointerId)) {
      const [x = 0, y = 0] = float.style.translate.split(' ').map(parseFloat);
      float.style.translate = `${(x || 0) + movementX}px ${(y || 0) + movementY}px`;
    }
  }
  return (
    <section className="scene" onPointerMove={lean}>
      {OBJECTS.map(([art, x, y, size, turn, depth], i) => (
        <div
          key={art}
          className="float"
          onPointerDown={pull}
          onPointerMove={pull}
          onPointerUp={pull}
          onPointerCancel={pull}
          style={
            { '--x': x, '--y': y, '--size': size, '--turn': `${turn}deg`, '--depth': depth, '--i': i, zIndex: depth < 0 ? 0 : 2 } as CSSProperties
          }
        >
          <div className="lean">
            <Art name={art} />
          </div>
        </div>
      ))}
      <div className="scene-words">{children}</div>
    </section>
  );
}
