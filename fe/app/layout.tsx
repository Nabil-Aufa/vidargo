import './globals.css';

import type { Metadata, Viewport } from 'next';
import { Funnel_Display, Funnel_Sans } from 'next/font/google';
import type { ReactNode } from 'react';

import { SITE_NAME } from '@/lib/site';
import { THEME_SCRIPT } from '@/lib/theme';

const display = Funnel_Display({ subsets: ['latin'], weight: '700', variable: '--font-display' });
const body = Funnel_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-body' });

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description:
    'License your video to a brand. If it stays up after the term, their deposit pays you by the second until it comes down.',
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0c0a' },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    // The theme script may add an attribute before React takes over.
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
