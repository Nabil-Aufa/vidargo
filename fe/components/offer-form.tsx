'use client';

import { PLATFORM } from 'be/decide';
import { sendWithRetry } from 'be/send';
import {
  CONTEST_WINDOWS,
  MAX_TERM,
  MEDIATION_WINDOW,
  UNITS,
  type ContestWindow,
  type Unit,
} from 'be/terms';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';

import { parseUsdc, usdc } from '@/lib/format';
import { useWallet } from '@/lib/wallet';

import { Art } from './art';
import { Icon } from './icon';
import { Money } from './money';
import { Segments } from './segments';
import { useTask } from './toast';

const PLACES = [
  { bit: PLATFORM.youtube, name: 'YouTube', how: 'Closes by proof' },
  { bit: PLATFORM.meta, name: 'Facebook and Instagram', how: 'Closes by report' },
  { bit: PLATFORM.tiktok, name: 'TikTok', how: 'Closes by report' },
];

const EMPTY = { title: '', fee: '', term: '30', rate: '', deposit: '', mediator: '' };
type Name = keyof typeof EMPTY;
type Errors = Partial<Record<Name | 'platforms', string>>;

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
  const [contest, setContest] = useState<ContestWindow>('7');
  const [platforms, setPlatforms] = useState<number>(PLATFORM.youtube);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const { busy, run } = useTask();
  // Stays set while the new licence opens, so it cannot be created twice.
  const [created, setCreated] = useState(false);
  const waiting = busy || created;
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
    if (!/^\d+$/.test(values.term) || Number(values.term) < 1 || BigInt(values.term) > MAX_TERM) {
      found.term = `Enter a whole number of ${unit}, from 1 to ${MAX_TERM}.`;
    }
    if (!rate) found.rate = amount;
    if (!deposit) found.deposit = amount;
    if (rate && deposit && rate > deposit) {
      found.deposit = `The deposit must cover at least one ${one} of overtime.`;
    }
    if (!/^[GC][A-Z2-7]{55}$/.test(values.mediator.trim())) {
      found.mediator = 'Enter a Stellar address: 56 characters starting with G or C.';
    } else if (values.mediator.trim() === address) {
      found.mediator = 'The mediator must be someone else, not you.';
    }
    return found;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (waiting) return;
    if (!client || !address) {
      setErrors({});
      void run(connect);
      return;
    }
    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first || !fee || !deposit || !rate) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    void run(async () => {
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
            challenge_secs: BigInt(contest) * UNITS[unit],
            mediation_secs: MEDIATION_WINDOW * UNITS[unit],
            mediator: values.mediator.trim(),
          },
        }),
      );
      setCreated(true);
      router.push(`/licence/${id}`);
    });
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
            onChange={(next) => {
              setUnit(next);
              // These two messages name the unit, so they would now be wrong.
              setErrors(({ term: _term, deposit: _deposit, ...rest }) => rest);
            }}
            options={[['days', 'Days'], ['minutes', 'Minutes (test)']]}
          />
          <small>
            {unit === 'days'
              ? 'For a real deal. Pick minutes to try a whole licence in one sitting.'
              : 'Test speed: every time limit on this licence runs in minutes instead of days. Pick days for a real deal.'}
          </small>
        </div>

        <div className="field">
          <Segments
            legend="Contest window"
            value={contest}
            onChange={setContest}
            options={CONTEST_WINDOWS.map((window) => [window, `${window} ${unit}`] as const)}
          />
          <small>
            After the video comes down, the rest of the deposit stays locked this long. If the video comes back, overtime
            counts as if it never stopped. In a dispute the mediator has {String(MEDIATION_WINDOW)} more {unit}.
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
          Agree on this person with the brand first: the app asks the brand for the same address. They decide disputes and
          can give you up to the whole deposit, but never hold the money.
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
        <button type="submit" className="button" disabled={waiting}>
          {waiting && <Icon name="spinner" />}
          {waiting ? 'Waiting for your wallet…' : client ? 'Create licence' : 'Connect wallet to continue'}
        </button>
      </aside>
    </form>
  );
}
