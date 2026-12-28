/**
 * A running amount. Digits that change slide in; the last two are dimmed so the
 * movement never hides the value.
 */
export function Money({ value, unit = 'USDC' }: { value: string; unit?: string }) {
  const dimFrom = value.length - (value.split('.')[1]?.length === 4 ? 2 : 0);
  return (
    // Sized by length, so a long amount shrinks instead of overflowing.
    <p className="money" style={{ '--chars': value.length } as React.CSSProperties}>
      <span className="hidden">{`${value} ${unit}`}</span>
      <span aria-hidden="true" className="digits">
        {[...value].map((char, i) => (
          <span key={`${value.length - i}${char}`} className={i >= dimFrom ? 'digit dim' : 'digit'}>
            {char}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="unit">
        {unit}
      </span>
    </p>
  );
}
