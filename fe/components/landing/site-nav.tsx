'use client';

import { useEffect, useState } from 'react';

import { appUrl, SITE_NAME } from '@/lib/site';

import { ThemeToggle } from '../theme-toggle';

const LINKS = [
  ['meter', 'The meter'],
  ['how', 'How it works'],
  ['sides', 'Who it is for'],
  ['proof', 'The proof'],
] as const;

export function SiteNav() {
  const [active, setActive] = useState('');

  useEffect(() => {
    function move() {
      const passed = LINKS.filter(([id]) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight / 4);
      setActive(passed.at(-1)?.[0] ?? '');
    }
    move();
    addEventListener('scroll', move, { passive: true });
    return () => removeEventListener('scroll', move);
  }, []);

  return (
    <header className="bar">
      <a href="#top" className="bar-home">
        <img src="/icon.svg" alt="" width={32} height={32} />
        {SITE_NAME}
      </a>
      <nav>
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={active === id || undefined}>
            {label}
          </a>
        ))}
      </nav>
      <div className="bar-end">
        <ThemeToggle />
        <a href={appUrl()} className="button small">
          Open the app
        </a>
      </div>
    </header>
  );
}
