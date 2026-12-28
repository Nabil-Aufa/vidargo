import type { CheckResult } from 'be/check';
import { readServiceKeys } from 'be/keys';
import { sweep } from 'be/sweep';

export const maxDuration = 300;

/** Vercel Cron calls this once a day, as a safety net for the check button. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Not allowed.' }, { status: 401 });
  }
  const done: CheckResult[] = [];
  const failed: number[] = [];
  await sweep(readServiceKeys(), {
    onResult: (result) => result.action && done.push(result),
    onError: (id, message) => {
      failed.push(id);
      console.error(`sweep ${id}`, message);
    },
  });
  return Response.json({ done, failed });
}
