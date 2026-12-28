'use client';

import { Icon } from './icon';

function toggle() {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  localStorage.setItem('theme', root.dataset.theme);
}

export function ThemeToggle() {
  return (
    <button type="button" className="round" onClick={toggle} aria-label="Switch between light and dark">
      <Icon name="moon" size={22} />
      <Icon name="sun" size={22} />
    </button>
  );
}
