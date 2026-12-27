import type { Metadata } from 'next';

import { OfferForm } from '@/components/offer-form';

export const metadata: Metadata = { title: 'New licence' };

export default function NewLicence() {
  return (
    <section className="narrow">
      <h1>New licence</h1>
      <p>You are the creator. Set the terms, then send the link to the brand.</p>
      <OfferForm />
    </section>
  );
}
