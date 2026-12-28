import type { LicenceRecord } from 'be/licences';

import { duration, inWords } from '@/lib/format';

const share = (part: bigint, whole: bigint) =>
  whole <= 0n ? 0 : Math.min(1, Math.max(0, Number((part * 10_000n) / whole) / 10_000));

/** The term, then the overtime the deposit can pay for. */
export function Timeline({ record, now }: { record: LicenceRecord; now: bigint }) {
  const { terms, starts_at, ends_at, closed_at } = record.licence;
  const until = closed_at ?? now;
  const late = until - ends_at;
  const covered = (terms.deposit * terms.period_secs) / terms.overtime_rate;
  // Keeps both parts readable when one is far longer than the other.
  const overtimeShare = Math.min(0.5, Math.max(0.2, share(covered, covered + terms.term_secs)));

  return (
    <div
      className="timeline"
      style={
        {
          '--over': overtimeShare,
          '--term-done': share(now - starts_at, terms.term_secs),
          '--over-done': share(late, covered),
        } as React.CSSProperties
      }
    >
      <div className="track" aria-hidden="true">
        <span />
        <span />
      </div>
      <p>
        <span>Term, {inWords(terms.term_secs)}</span>
        {late > 0n ? (
          <strong>{late > covered ? 'Deposit used up' : `Over by ${duration(late)}`}</strong>
        ) : (
          <span>Then the deposit covers {inWords(covered)}</span>
        )}
      </p>
    </div>
  );
}
