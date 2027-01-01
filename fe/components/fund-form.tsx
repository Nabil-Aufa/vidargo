'use client';

import { PLATFORM } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { isOrdinary, UNITS } from 'be/terms';
import { useState, type FormEvent } from 'react';

import { inWords, perPeriod, usdc, youtubeId } from '@/lib/format';
import { useWallet } from '@/lib/wallet';

import { Art, type ArtName } from './art';
import { Icon } from './icon';
import type { Actions } from './licence-actions';
import { useToast } from './toast';

const ADDRESS_LENGTH = 56;

/** The brand's last look before its money is locked. */
export function FundForm({ record, actions }: { record: LicenceRecord; actions: Actions }) {
  const { address, client } = useWallet();
  const show = useToast();
  const [agreed, setAgreed] = useState('');
  const { id, licence } = record;
  const { terms } = licence;

  if (!isOrdinary(terms)) {
    return (
      <div className="claim">
        <strong>Do not fund this one here</strong>
        <p>
          Its time limits are not ones this app offers, so it was made by calling the contract directly. Ask the creator
          for a new licence.
        </p>
      </div>
    );
  }

  const needsVideo = (terms.platforms & PLATFORM.youtube) !== 0;
  const contest = inWords(terms.challenge_secs);
  const risks: [art: ArtName, title: string, text: string][] = [
    ['term', `${usdc(terms.overtime_rate)} USDC a ${perPeriod(terms.period_secs)}`, 'if the video stays up late'],
    ['funded', contest, 'deposit locked after it comes down'],
    ['contest', 'If it comes back', 'all the late time counts'],
    ['dispute', `Up to ${usdc(terms.deposit)} USDC`, 'if the mediator rules against you'],
  ];
  const entered = agreed.trim();
  const matches = entered === terms.mediator;
  const differs = !matches && entered.length >= ADDRESS_LENGTH;

  function fund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const video = needsVideo ? youtubeId(String(form.get('video') ?? '')) : '';
    if (video === null) return show({ tone: 'error', text: 'That is not a YouTube video link.' });
    if (!client || !address || !matches) return;
    void actions.act('Money locked. The creator confirms the video next.', () =>
      client.fund({ id, brand: address, video_id: video }),
    );
  }

  return (
    <form onSubmit={fund} className="stack fund">
      <div className="claim">
        <strong>Before you lock the money</strong>
        <ul className="risks">
          {risks.map(([art, title, text]) => (
            <li key={art}>
              <Art name={art} />
              <p>
                <strong>{title}</strong>
                <small>{text}</small>
              </p>
            </li>
          ))}
        </ul>
        {terms.period_secs === UNITS.minutes && <small>Test licence: times run in minutes, not days.</small>}
        <details className="more">
          <summary>
            Full rules
            <Icon name="caret" size={18} />
          </summary>
          <ul className="rules">
            <li>After the term, overtime comes out of the deposit until the video is down.</li>
            <li>
              Once it is down, the rest of the deposit stays locked for at least {contest}. A dispute can add{' '}
              {inWords(terms.mediation_secs)}.
            </li>
            <li>
              If the video comes back in that time, overtime counts from the end of the term, including the time it was
              down.
            </li>
            <li>
              The mediator can give the creator up to the whole deposit as soon as the term starts. You cannot appeal.
            </li>
          </ul>
        </details>
      </div>

      <div className="stack">
        <div className="field">
          <label className="label" htmlFor="agreed">
            Mediator you agreed on
          </label>
          <input
            id="agreed"
            value={agreed}
            onChange={({ target }) => setAgreed(target.value)}
            required
            placeholder="G…"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={differs || undefined}
            aria-describedby="agreed-help"
          />
          {differs ? (
            <small id="agreed-help" className="error" role="alert">
              <Icon name="warning" />
              <span>
                This licence names someone else: <span className="address">{terms.mediator}</span>. Do not lock the money
                until you both agree.
              </span>
            </small>
          ) : (
            <small id="agreed-help">
              {matches
                ? 'The same address as on this licence.'
                : 'Paste the address you both agreed on. The button unlocks when it matches.'}
            </small>
          )}
        </div>

        {needsVideo && (
          <label className="field">
            <span className="label">Link to the upload on your YouTube channel</span>
            <input name="video" required placeholder="https://youtu.be/…" />
            <small>Public or unlisted. Delete it or make it private to close the licence.</small>
          </label>
        )}
        <button className="button" disabled={actions.busy || !matches}>
          Accept and lock {usdc(terms.fee + terms.deposit)} USDC
        </button>
      </div>
    </form>
  );
}
