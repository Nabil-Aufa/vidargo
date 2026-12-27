/** Segments in order a–g, drawn on a 60×100 grid. */
const SEGMENTS = [
  '12,4 48,4 42,13 18,13',
  '51,7 51,46 47,49 42,44 42,16',
  '51,54 51,93 42,84 42,56 47,51',
  '12,96 18,87 42,87 48,96',
  '9,54 13,51 18,56 18,84 9,93',
  '9,7 18,16 18,44 13,49 9,46',
  '15,50 19,45.5 41,45.5 45,50 41,54.5 19,54.5',
];

const LIT: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
  '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g',
};

/** A taxi-meter readout. Screen readers get `label` instead of the shapes. */
export function SevenSegment({ value, label }: { value: string; label: string }) {
  const digits: { digit: string; dot: boolean }[] = [];
  for (const character of value) {
    const last = digits.at(-1);
    if (character === '.' && last) last.dot = true;
    else digits.push({ digit: character, dot: false });
  }
  return (
    <svg className="segments" viewBox={`-4 0 ${digits.length * 64 + 4} 100`} role="img" aria-label={label}>
      <g transform="skewX(-5) translate(4 0)">
        {digits.map(({ digit, dot }, position) => (
          <g key={digits.length - position} transform={`translate(${position * 64} 0)`}>
            {SEGMENTS.map((points, index) => (
              <polygon
                key={points}
                points={points}
                className={LIT[digit]?.includes('abcdefg'[index]!) ? 'lit' : undefined}
              />
            ))}
            {dot && <circle cx="58" cy="92" r="4.5" className="lit" />}
          </g>
        ))}
      </g>
    </svg>
  );
}
