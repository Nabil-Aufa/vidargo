import type { Status as Generated } from './bindings.ts';

/**
 * The generated bindings load the whole Stellar SDK. Rules that only need to
 * compare a status import it from here; the type keeps both in step.
 */
export const Status: typeof Generated = {
  Offered: 0,
  Funded: 1,
  Active: 2,
  Settled: 3,
  Cancelled: 4,
};
