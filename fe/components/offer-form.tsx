'use client';

import { PLATFORM } from 'be/decide';
import { sendWithRetry } from 'be/send';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';

import { parseUsdc, readableError, usdc } from '@/lib/format';
import { MEDIATION_WINDOW, REPORT_WINDOW } from '@/lib/site';
import { useWallet } from '@/lib/wallet';

import { Art } from './art';
import { Icon } from './icon';
import { Money } from './money';
import { Segments } from './segments';

const UNITS = { days: 86_400n, minutes: 60n } as const;
type Unit = keyof typeof UNITS;

const PLACES = [
  { bit: PLATFORM.youtube, name: 'YouTube', how: 'Closes by proof' },
  { bit: PLATFORM.meta, name: 'Facebook and Instagram', how: 'Closes by report' },
  { bit: PLATFORM.tiktok, name: 'TikTok', how: 'Closes by report' },
];

const EMPTY = { title: '', fee: '', term: '30', rate: '', deposit: '', mediator: '' };
type Name = keyof typeof EMPTY;
type Errors = Partial<Record<Name | 'platforms' | 'form', string>>;

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  name: Name;
  label: string;
  unit?: string;
  error?: string;
  children?: ReactNode;
}

function Field({ name, label, unit, error, children, ...input }: FieldProps) {
  const help = error || children ? `${name}-help` : undefined;
  return (
    <div className="field">
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <span className="with-unit">
        <input id={name} name={name} aria-invalid={error ? true : undefined} aria-describedby={help} {...input} />
        {unit && <span>{unit}</span>}
      </span>
      {error ? (
        <small id={help} className="error">
          <Icon name="warning" />
          {error}
        </small>
      ) : (
        children && <small id={help}>{children}</small>
      )}
    </div>
  );
}

export function OfferForm() {
  const { client, address, connect } = useWallet();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [unit, setUnit] = useState<Unit>('days');
  const [platforms, setPlatforms] = useState<number>(PLATFORM.youtube);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const one = unit === 'days' ? 'day' : 'minute';

  const fee = parseUsdc(values.fee);
  const deposit = parseUsdc(values.deposit);
  const rate = parseUsdc(values.rate);
  const covered = deposit && rate ? Number((deposit * 10n) / rate) / 10 : null;

  function field(name: Name) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: ({ target }: { target: HTMLInputElement }) => {
        setValues((current) => ({ ...current, [name]: target.value }));
        setErrors(({ [name]: _fixed, ...rest }) => rest);
      },
    };
  }

  function validate(): Errors {
    const found: Errors = {};
    const amount = 'Enter an amount above zero, such as 100 or 12.50.';
    if (!values.title.trim()) found.title = 'Give the video a name you will both recognise.';
    if (platforms === 0) found.platforms = 'Pick at least one place the brand may use the video.';
    if (!fee) found.fee = amount;
    if (!/^\d+$/.test(values.term) || Number(values.term) < 1 || Number(values.term) > 730) {
      found.term = `Enter a whole number of ${unit}, from 1 to 730.`;
    }
    if (!rate) found.rate = amount;
    if (!deposit) found.deposit = amount;
    if (rate && deposit && rate > deposit) {
      found.deposit = `The deposit must cover at least one ${one} of overtime.`;
    }
    if (!/^[GC][A-Z2-7]{55}$/.test(values.mediator.trim())) {
      found.mediator = 'Enter a Stellar address: 56 characters starting with G or C.';
    }
    return found;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !address) {
      setErrors({});
      await connect().catch((cause: unknown) => setErrors({ form: readableError(cause) }));
      return;
    }
    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first || !fee || !deposit || !rate) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setBusy(true);
    try {
      const { value: id } = await sendWithRetry(() =>
        client.offer({
          creator: address,
          terms: {
            title: values.title.trim(),
            platforms,
            fee,
            deposit,
            overtime_rate: rate,
            period_secs: UNITS[unit],
            term_secs: BigInt(values.term) * UNITS[unit],
            challenge_secs: BigInt(REPORT_WINDOW) * UNITS[unit],
            mediation_secs: BigInt(MEDIATION_WINDOW) * UNITS[unit],
            mediator: values.mediator.trim(),
          },
        }),
      );
      router.push(`/licence/${id}`);
    } catch (cause) {
      setErrors({ form: readableError(cause) });
      setBusy(false);
    }
  }

  return (
    <form ref={form} onSubmit={submit} className="columns offer" noValidate>
      <div className="stack">
        <Field {...field('title')} label="What is the video?" maxLength={80} placeholder="Serum review, 30 seconds" />

        <fieldset className="field">
          <legend className="label">Where may the brand use it?</legend>
          {PLACES.map(({ bit, name, how }) => (
            <label key={bit} className="choice">
              <input
                type="checkbox"
                name="platforms"
                checked={(platforms & bit) !== 0}
                onChange={() => {
                  setPlatforms((current) => current ^ bit);
                  setErrors(({ platforms: _fixed, ...rest }) => rest);
                }}
              />
              <span>
                <strong>{name}</strong>
                <small>{how}</small>
              </span>
            </label>
          ))}
          {errors.platforms ? (
            <small className="error" role="alert">
              <Icon name="warning" />
              {errors.platforms}
            </small>
          ) : (
            (platforms & PLATFORM.youtube) !== 0 &&
            platforms !== PLATFORM.youtube && (
              <small>A YouTube proof says nothing about the other places, so this licence closes by report.</small>
            )
          )}
        </fieldset>

        <div className="field">
          <Segments
            legend="Count time in"
            value={unit}
            onChange={setUnit}
            options={[['days', 'Days'], ['minutes', 'Minutes']]}
          />
          <small>
            Contest window: {REPORT_WINDOW} {unit}. Mediator’s deadline: {MEDIATION_WINDOW} {unit}.
            {unit === 'days' && ' Use minutes to try a whole licence in one sitting.'}
          </small>
        </div>

        <div className="pair">
          <Field {...field('fee')} label="Fee" unit="USDC" inputMode="decimal" placeholder="100" />
          <Field {...field('term')} label="Term" unit={unit} inputMode="numeric" />
          <Field {...field('rate')} label={`Overtime per ${one}`} unit="USDC" inputMode="decimal" placeholder="5" />
          <Field {...field('deposit')} label="Deposit" unit="USDC" inputMode="decimal" placeholder="50" />
        </div>

        <Field
          {...field('mediator')}
          label="Mediator’s Stellar address"
          placeholder="G…"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        >
          Someone you both trust. They only decide disputes, and never hold the money.
        </Field>
      </div>

      <aside className="summary">
        <Art name="offer" />
        <p>The brand locks</p>
        <Money value={usdc((fee ?? 0n) + (deposit ?? 0n))} />
        <p>
          {covered === null
            ? 'The fee and the deposit together. The deposit is the most you can get for overtime and penalties.'
            : `The deposit covers ${covered} ${covered === 1 ? one : unit} of overtime. It is the most you can get for overtime and penalties.`}
        </p>
        <button type="submit" className="button" disabled={busy}>
          {busy && <Icon name="spinner" />}
          {busy ? 'Waiting for your wallet…' : client ? 'Create licence' : 'Connect wallet to continue'}
        </button>
        {errors.form && (
          <p role="alert" className="notice" data-tone="error">
            <Icon name="warning" size={24} />
            {errors.form}
          </p>
        )}
      </aside>
    </form>
  );
}
