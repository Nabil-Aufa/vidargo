'use client';

import { feeEarned, overtimeOwed, type MeterTerms } from 'be/meter';
import { useId, useState } from 'react';

import { usdc } from '@/lib/format';
import type { Lamp } from '@/lib/stage';

import { Meter } from './meter';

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
  const lamp: Lamp = late > 0 ? 'overtime' : 'running';

  return (
    <div className="try">
      <Meter
        lamp={lamp}
        status={late > 0 ? 'Overtime' : 'In term'}
        main={{ label: 'Overtime owed', value: usdc(overtime) }}
        readouts={[
          { label: 'Fee earned', value: usdc(fee) },
          { label: 'Deposit left', value: usdc(TERMS.deposit - overtime) },
        ]}
      />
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
      <p className="note">
        Calculator with example terms: 100 USDC for 30 days, 50 deposit, 5 a day after that.
      </p>
    </div>
  );
}
