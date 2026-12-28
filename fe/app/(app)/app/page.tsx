import type { Metadata } from 'next';

import { HomeView } from '@/components/home-view';

export const metadata: Metadata = { title: 'Licences' };

export default function AppHome() {
  return <HomeView />;
}
