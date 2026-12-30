import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app-header';
import { Footer } from '@/components/footer';
import { ToastProvider } from '@/components/toast';
import { WalletProvider } from '@/lib/wallet';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <WalletProvider>
        <ToastProvider>
          <AppHeader />
          <main className="wrap">{children}</main>
        </ToastProvider>
      </WalletProvider>
      <Footer />
    </div>
  );
}
