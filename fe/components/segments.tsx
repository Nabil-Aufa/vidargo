'use client';

import { useId } from 'react';

interface Props<T extends string> {
  legend: string;
  hideLegend?: boolean;
  value: T;
  options: readonly (readonly [NoInfer<T>, string])[];
  onChange(value: NoInfer<T>): void;
}

/** Two choices with a sliding marker. Plain radio buttons underneath. */
export function Segments<T extends string>({ legend, hideLegend, value, options, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="field">
      <legend className={hideLegend ? 'hidden' : undefined}>{legend}</legend>
      <div className="segments" data-second={value === options[1]?.[0] || undefined}>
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
