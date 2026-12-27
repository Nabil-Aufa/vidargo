import type { Lamp } from '@/lib/stage';

import { SevenSegment } from './seven-segment';

export interface Readout {
  label: string;
  value: string;
}

interface MeterProps {
  lamp: Lamp;
  status: string;
  /** The big number and what it counts. */
  main: Readout;
  readouts: Readout[];
}

/** The taxi meter: roof lamp, red digits, and the split underneath. */
export function Meter({ lamp, status, main, readouts }: MeterProps) {
  return (
    <figure className="meter" data-lamp={lamp}>
      <div className="lamp">{status}</div>
      <div className="housing">
        <div className="display">
          <p>{main.label}</p>
          <SevenSegment value={main.value.padStart(6, ' ')} label={`${main.value} USDC`} />
          <span>USDC</span>
        </div>
        <dl className="readouts">
          {readouts.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </figure>
  );
}
