import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LicenceView } from '@/components/licence-view';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Licence ${(await params).id}` };
}

export default async function LicencePage({ params }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  return <LicenceView id={Number(id)} />;
}
