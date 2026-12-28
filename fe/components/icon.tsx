/** Stroke icons on a 24 px grid, drawn for this app so no icon package is needed. */
const PATHS = {
  dashed: 'M10 3.2a9 9 0 0 1 4 0M18.4 5.6a9 9 0 0 1 2 3.4M20.8 14a9 9 0 0 1-2 3.6M14 20.8a9 9 0 0 1-4 0M5.4 18.2a9 9 0 0 1-2-3.4M3.2 10a9 9 0 0 1 2-3.8',
  lock: 'M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8 11V7.5a4 4 0 0 1 8 0V11',
  play: 'M7.5 5v14l11-7z',
  pause: 'M8 5v14M16 5v14',
  warning: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.5v5.5M12 16.4v.1',
  hourglass: 'M7 3.5h10M7 20.5h10M8 3.5v3.8l4 4.7-4 4.7v3.8M16 3.5v3.8L12 12l4 4.7v3.8',
  split: 'M10 4a8 8 0 1 0 0 16zM14.5 4.4a8 8 0 0 1 0 15.2z',
  'check-circle': 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM8.2 12.3l2.6 2.6 5-5.4',
  'x-circle': 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9 9l6 6M15 9l-6 6',
  spinner: 'M12 3a9 9 0 1 1-8.5 6',
  arrow: 'M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5',
  external: 'M7 17L17 7M8.5 7H17v8.5',
  caret: 'M5.5 9l6.5 6.5L18.5 9',
  wallet: 'M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5.5A1.5 1.5 0 0 1 4 6.5A1.5 1.5 0 0 1 5.5 5H17M16 13.5v.1',
  plus: 'M12 5v14M5 12h14',
  list: 'M4.5 7h15M4.5 12h15M4.5 17h15',
  sun: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className={`icon icon-${name}`} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
