const UNIT = 10_000_000n;

/** USDC with two decimals, rounded down so a display never overstates. */
export function usdc(amount: bigint): string {
  const cents = (amount < 0n ? 0n : amount) / (UNIT / 100n);
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

/** Four decimals, for a number that should be seen moving. */
export function usdcFine(amount: bigint): string {
  const parts = (amount < 0n ? 0n : amount) / (UNIT / 10_000n);
  return `${parts / 10_000n}.${String(parts % 10_000n).padStart(4, '0')}`;
}

const PERIODS: Record<string, string> = { 86400: 'day', 3600: 'hour', 60: 'minute', 1: 'second' };

/** "day" for a round period, "2 d" for any other. */
export function perPeriod(seconds: bigint): string {
  return PERIODS[String(seconds)] ?? duration(seconds);
}

/** "30 days" for a whole number of one unit, for use in sentences. */
export function inWords(seconds: bigint): string {
  for (const [size, name] of Object.entries(PERIODS).sort(([a], [b]) => Number(b) - Number(a))) {
    const count = seconds / BigInt(size);
    if (count > 0n && seconds % BigInt(size) === 0n) return `${count} ${name}${count === 1n ? '' : 's'}`;
  }
  return duration(seconds);
}

/** Parses "12.5" into the token's smallest unit, or null if it is not an amount. */
export function parseUsdc(text: string): bigint | null {
  const match = /^(\d{1,9})(?:\.(\d{1,7}))?$/.exec(text.trim());
  if (!match) return null;
  return BigInt(match[1]!) * UNIT + BigInt((match[2] ?? '').padEnd(7, '0'));
}

export function duration(seconds: bigint | number): string {
  let left = Math.max(0, Number(seconds));
  const parts: string[] = [];
  for (const [size, name] of [[86_400, 'd'], [3_600, 'h'], [60, 'min'], [1, 's']] as const) {
    const count = Math.floor(left / size);
    if (count > 0) parts.push(`${count} ${name}`);
    left -= count * size;
    if (parts.length === 2) break;
  }
  return parts.join(' ') || '0 s';
}

export function dateTime(seconds: bigint): string {
  return new Date(Number(seconds) * 1000).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** Accepts a bare id or any common YouTube link. */
export function youtubeId(text: string): string | null {
  const value = text.trim();
  if (VIDEO_ID.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^(www|m)\./, '');
    const path = url.pathname.split('/');
    const id =
      host === 'youtu.be'
        ? path[1]
        : host === 'youtube.com'
          ? (url.searchParams.get('v') ?? (/^(shorts|embed|live)$/.test(path[1] ?? '') ? path[2] : null))
          : null;
    return id && VIDEO_ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** Turns wallet and network errors into something a person can act on. */
export function readableError(error: unknown): string {
  const text =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : String(error);
  if (/trustline/i.test(text)) {
    return 'This wallet cannot hold USDC yet. Add Circle’s testnet USDC in your wallet, then try again.';
  }
  if (/balance is not sufficient|resulting balance/i.test(text)) {
    return 'This wallet does not have enough testnet USDC.';
  }
  if (/account not found/i.test(text)) {
    return 'This wallet does not exist on testnet yet. Fund it with Friendbot first.';
  }
  if (/reject|declin|denied|closed the modal/i.test(text)) return 'You cancelled the request.';
  return text.split('\n')[0]!.slice(0, 200);
}
