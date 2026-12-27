import './globals.css';

import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import type { ReactNode } from 'react';

import { CONTRACT_ID, NETWORK } from 'be/contract/network';

import { Header } from '@/components/header';
import { SITE_NAME } from '@/lib/site';
import { WalletProvider } from '@/lib/wallet';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font' });

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description:
    'License your video to a brand. If it stays up after the term, the meter charges their deposit until it comes down.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <WalletProvider>
          <Header />
          <main>{children}</main>
        </WalletProvider>
        <footer>
          <p>Runs on Stellar testnet. Test money only, not audited.</p>
          <a href={`${NETWORK.explorer}/contract/${CONTRACT_ID}`}>See the contract</a>
          <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>
          <a href="https://policies.google.com/privacy">Google Privacy Policy</a>
        </footer>
      </body>
    </html>
  );
}
