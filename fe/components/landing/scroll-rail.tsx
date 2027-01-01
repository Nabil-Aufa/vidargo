'use client';

import Lenis from 'lenis';
import { useEffect, useRef, type PointerEvent } from 'react';

/** Smooth scrolling, and a thin line in place of the browser's scroll bar. */
export function ScrollRail() {
  const rail = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis>(null);

  useEffect(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lenis.current = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
    }
    function move() {
      const end = document.documentElement.scrollHeight - innerHeight;
      rail.current!.style.setProperty('--at', String(end > 0 ? scrollY / end : 0));
    }
    move();
    addEventListener('scroll', move, { passive: true });
    addEventListener('resize', move);
    return () => {
      removeEventListener('scroll', move);
      removeEventListener('resize', move);
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, []);

  function drag({ currentTarget, clientY, pointerId, type }: PointerEvent<HTMLDivElement>) {
    if (type === 'pointerdown') currentTarget.setPointerCapture(pointerId);
    if (!currentTarget.hasPointerCapture(pointerId)) return;
    const { top, height } = currentTarget.getBoundingClientRect();
    const part = Math.min(1, Math.max(0, (clientY - top - 36) / (height - 72)));
    const goal = part * (document.documentElement.scrollHeight - innerHeight);
    if (lenis.current) lenis.current.scrollTo(goal, { lerp: 0.2 });
    else scrollTo(0, goal);
  }

  return (
    <div ref={rail} className="rail" aria-hidden="true" onPointerDown={drag} onPointerMove={drag}>
      <i />
    </div>
  );
}
