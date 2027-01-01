'use client';

import { useId, type CSSProperties } from 'react';

interface Props<T extends string> {
  legend: string;
  hideLegend?: boolean;
  value: T;
  options: readonly (readonly [NoInfer<T>, string])[];
  onChange(value: NoInfer<T>): void;
}

/** A few choices with a sliding marker. Plain radio buttons underneath. */
export function Segments<T extends string>({ legend, hideLegend, value, options, onChange }: Props<T>) {
  const name = useId();
  const at = options.findIndex(([option]) => option === value);
  return (
    <fieldset className="field">
      <legend className={hideLegend ? 'hidden' : undefined}>{legend}</legend>
      <div className="segments" style={{ '--count': options.length, '--at': at } as CSSProperties}>
        {options.map(([option, label]) => (
          <label key={option}>
            <input
              type="radio"
              className="hidden"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
