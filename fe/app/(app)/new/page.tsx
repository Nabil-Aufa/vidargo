import type { Metadata } from 'next';

import { OfferForm } from '@/components/offer-form';

export const metadata: Metadata = { title: 'New licence' };

export default function NewLicence() {
  return (
    <>
      <header className="page-head">
        <h1>New licence</h1>
        <p className="lead">Set the terms. You get a link to send to the brand.</p>
      </header>
      <OfferForm />
    </>
  );
}
