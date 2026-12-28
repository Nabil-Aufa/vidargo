import Link from 'next/link';

import { Art } from '@/components/art';
import { SITE_NAME } from '@/lib/site';

export default function NotFound() {
  return (
    <main className="wrap empty">
      <Art name="offer" />
      <h1>Nothing is playing here</h1>
      <p className="lead">This page does not exist, or the link is missing a piece.</p>
      <Link href="/" className="button">
        Back to {SITE_NAME}
      </Link>
    </main>
  );
}
