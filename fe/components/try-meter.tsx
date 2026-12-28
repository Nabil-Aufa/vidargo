'use client';

import { feeEarned, overtimeOwed, type MeterTerms } from 'be/meter';
import { useId, useState } from 'react';

import { usdc } from '@/lib/format';

import { Art } from './art';
import { Chip } from './chip';
import { Money } from './money';

const DAY = 86_400n;
const USDC = 10_000_000n;
const TERM_DAYS = 30;
const TERMS: MeterTerms = {
  fee: 100n * USDC,
  deposit: 50n * USDC,
  overtime_rate: 5n * USDC,
  period_secs: DAY,
  term_secs: BigInt(TERM_DAYS) * DAY,
};

/** A calculator, not a licence: it runs the contract's formula on example terms. */
export function TryMeter() {
  const [day, setDay] = useState(34);
  const slider = useId();
  const elapsed = BigInt(day) * DAY;
  const fee = feeEarned(TERMS, elapsed);
  const overtime = overtimeOwed(TERMS, elapsed - TERMS.term_secs);
  const late = Math.max(0, day - TERM_DAYS);

  return (
    <div className="calculator">
      <Chip
        stage={
          late > 0
            ? { key: 'overtime', label: 'Overtime', icon: 'warning' }
            : { key: 'term', label: 'In term', icon: 'play' }
        }
      />
      <Art name={late > 0 ? 'overtime' : 'term'} />
      <div className="calculator-text">
        <p>{late > 0 ? 'Overtime owed' : 'Fee earned'}</p>
        <Money value={usdc(late > 0 ? overtime : fee)} />
        <label htmlFor={slider}>
          {late > 0
            ? `Day ${day}: the video is up ${late} ${late === 1 ? 'day' : 'days'} too long`
            : `Day ${day} of ${TERM_DAYS}: the brand is within its term`}
        </label>
        <input
          id={slider}
          type="range"
          min={0}
          max={45}
          value={day}
          onChange={(event) => setDay(Number(event.target.value))}
        />
        <small>Example terms: 100 USDC for 30 days, 50 deposit, 5 a day after that.</small>
      </div>
    </div>
  );
}
