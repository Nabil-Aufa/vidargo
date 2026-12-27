import { Status } from './contract/bindings.ts';
import type { LicenceRecord } from './licences.ts';
import type { VideoState } from './youtube.ts';

export const PLATFORM = { youtube: 1, meta: 2, tiktok: 4 } as const;

export type Action = 'prove-gone' | 'prove-live' | 'settle';

/** Whether reading the video could change anything for this licence. */
export function needsVideoCheck({ licence }: LicenceRecord): boolean {
  if (licence.status !== Status.Active) return false;
  const { platforms } = licence.terms;
  // YouTube alone can stop the meter only when it is the sole platform, but
  // it can always show that a video reported as down is still up.
  return licence.closed_at == null
    ? platforms === PLATFORM.youtube
    : (platforms & PLATFORM.youtube) !== 0;
}

/**
 * The one step the contract would accept now, or null. Mirrors the contract's
 * rules so that no proof quota or transaction is spent on a sure refusal.
 */
export function decide(
  record: LicenceRecord,
  video: VideoState | null,
  now: number,
): Action | null {
  const { licence, balance } = record;
  if (licence.status !== Status.Active) return null;

  if (needsVideoCheck(record)) {
    const running = licence.closed_at == null;
    if (running && video === 'gone') return 'prove-gone';
    if (!running && video === 'live') return 'prove-live';
  }

  const mediationEnds =
    licence.disputed_at == null
      ? 0
      : Number(licence.disputed_at + licence.terms.mediation_secs);
  if (now < mediationEnds) return null;

  const depositUsedUp = balance.refundable === 0n && now >= Number(licence.ends_at);
  const windowOver = balance.settles_at != null && now >= Number(balance.settles_at);
  return windowOver || (balance.settles_at == null && depositUsedUp) ? 'settle' : null;
}
