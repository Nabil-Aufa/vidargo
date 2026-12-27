'use client';

import { PLATFORM } from 'be/decide';
import { sendWithRetry } from 'be/send';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { parseUsdc, readableError } from '@/lib/format';
import { MEDIATION_WINDOW, REPORT_WINDOW } from '@/lib/site';
import { useWallet } from '@/lib/wallet';

const UNITS = { days: 86_400n, minutes: 60n } as const;
type Unit = keyof typeof UNITS;

const PLACES = [
  { bit: PLATFORM.youtube, name: 'YouTube', how: 'closes by proof' },
  { bit: PLATFORM.meta, name: 'Facebook and Instagram', how: 'closes by report' },
  { bit: PLATFORM.tiktok, name: 'TikTok', how: 'closes by report' },
];

export function OfferForm() {
  const { client, address, connect } = useWallet();
  const router = useRouter();
  const [unit, setUnit] = useState<Unit>('days');
  const [platforms, setPlatforms] = useState<number>(PLATFORM.youtube);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const one = unit === 'days' ? 'day' : 'minute';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!client || !address) {
      await connect().catch((cause: unknown) => setError(readableError(cause)));
      return;
    }
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const fee = parseUsdc(text('fee'));
    const deposit = parseUsdc(text('deposit'));
    const rate = parseUsdc(text('rate'));
    if (!fee || !deposit || !rate) return setError('Enter amounts above zero, such as 100 or 12.50.');
    if (rate > deposit) return setError(`The deposit must cover at least one ${one} of overtime.`);
    if (platforms === 0) return setError('Pick at least one place the brand may use the video.');

    setBusy(true);
    try {
      const { value: id } = await sendWithRetry(() =>
        client.offer({
          creator: address,
          terms: {
            title: text('title'),
            platforms,
            fee,
            deposit,
            overtime_rate: rate,
            period_secs: UNITS[unit],
            term_secs: BigInt(text('term')) * UNITS[unit],
            challenge_secs: BigInt(REPORT_WINDOW) * UNITS[unit],
            mediation_secs: BigInt(MEDIATION_WINDOW) * UNITS[unit],
            mediator: text('mediator'),
          },
        }),
      );
      router.push(`/licence/${id}`);
    } catch (cause) {
      setError(readableError(cause));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <label>
        What is the video?
        <input name="title" required maxLength={80} placeholder="Serum review, 30 seconds" />
      </label>

      <fieldset>
        <legend>Where may the brand use it?</legend>
        {PLACES.map(({ bit, name, how }) => (
          <label key={bit} className="check">
            <input
              type="checkbox"
              checked={(platforms & bit) !== 0}
              onChange={() => setPlatforms((current) => current ^ bit)}
            />
            {name} <small>{how}</small>
          </label>
        ))}
        {(platforms & PLATFORM.youtube) !== 0 && platforms !== PLATFORM.youtube && (
          <p className="note">
            A YouTube proof says nothing about the other places, so this licence closes by report.
          </p>
        )}
      </fieldset>

      <div className="pair">
        <label>
          Fee in USDC
          <input name="fee" required inputMode="decimal" placeholder="100" />
        </label>
        <label>
          Term in {unit}
          <input name="term" type="number" required min={1} max={730} defaultValue={30} />
        </label>
        <label>
          Overtime per {one}
          <input name="rate" required inputMode="decimal" placeholder="5" />
        </label>
        <label>
          Deposit
          <input name="deposit" required inputMode="decimal" placeholder="50" />
        </label>
      </div>
      <p className="note">
        The deposit is the most you can ever get for overtime and penalties. Choose it with that in
        mind.
      </p>

      <label>
        Mediator’s Stellar address
        <input
          name="mediator"
          required
          pattern="[GC][A-Z2-7]{55}"
          title="A Stellar address: 56 characters starting with G or C"
          placeholder="G…"
          autoComplete="off"
          spellCheck={false}
        />
        <small>Someone you both trust. They only decide disputes, and never hold the money.</small>
      </label>

      <fieldset>
        <legend>Count time in</legend>
        {(Object.keys(UNITS) as Unit[]).map((option) => (
          <label key={option} className="check">
            <input
              type="radio"
              name="unit"
              checked={unit === option}
              onChange={() => setUnit(option)}
            />
            {option === 'days' ? 'Days' : 'Minutes'}{' '}
            {option === 'minutes' && <small>to try the whole licence in one sitting</small>}
          </label>
        ))}
        <p className="note">
          Contest window: {REPORT_WINDOW} {unit}. Mediator’s deadline: {MEDIATION_WINDOW} {unit}.
        </p>
      </fieldset>

      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy ? 'Waiting for your wallet…' : client ? 'Create licence' : 'Connect wallet to continue'}
      </button>
    </form>
  );
}
