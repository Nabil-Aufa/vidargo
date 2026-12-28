import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app-header';
import { Footer } from '@/components/footer';
import { WalletProvider } from '@/lib/wallet';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <WalletProvider>
        <AppHeader />
        <main className="wrap">{children}</main>
      </WalletProvider>
      <Footer />
    </div>
  );
}
