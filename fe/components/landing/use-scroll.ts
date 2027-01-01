import { useEffect, useEffectEvent, type RefObject } from 'react';

/**
 * Calls back with how far a tall section has been scrolled, from 0 to 1, and
 * only while that section is on the screen or close to it.
 */
export function useScroll(section: RefObject<HTMLElement | null>, onMove: (progress: number) => void) {
  const move = useEffectEvent(onMove);
  useEffect(() => {
    let frame = 0;
    function read() {
      frame = 0;
      if (!section.current) return;
      const { top, bottom, height } = section.current.getBoundingClientRect();
      if (top > innerHeight * 1.5 || bottom < -innerHeight * 0.5) return;
      move(Math.min(1, Math.max(0, -top / Math.max(1, height - innerHeight))));
    }
    const wake = () => {
      frame ||= requestAnimationFrame(read);
    };
    wake();
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    return () => {
      removeEventListener('scroll', wake);
      removeEventListener('resize', wake);
      cancelAnimationFrame(frame);
    };
  }, [section]);
}

/** 0 before `from`, 1 after `to`, and a soft start and stop in between. */
export function ease(value: number, from = 0, to = 1) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
