'use client';

import { PLATFORM } from 'be/decide';
import type { LicenceRecord } from 'be/licences';
import { isOrdinary, UNITS } from 'be/terms';
import { useState, type FormEvent } from 'react';

import { inWords, perPeriod, usdc, youtubeId } from '@/lib/format';
import { useWallet } from '@/lib/wallet';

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
  const deposit = usdc(terms.deposit);
  const contest = inWords(terms.challenge_secs);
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
    <form onSubmit={fund} className="stack">
      <div className="claim">
        <strong>Before you lock the money</strong>
        <ul className="risks">
          {terms.period_secs === UNITS.minutes && (
            <li>This is a test licence: every time limit runs in minutes, not days. Do not use it for a real deal.</li>
          )}
          <li>
            After the term, overtime takes {usdc(terms.overtime_rate)} USDC per {perPeriod(terms.period_secs)} until the
            video is down.
          </li>
          <li>
            Once it is down, the rest of the deposit stays locked for at least {contest}. A dispute can add{' '}
            {inWords(terms.mediation_secs)}.
          </li>
          <li>
            If the video comes back in that time, overtime counts from the end of the term, including the time it was
            down.
          </li>
          <li>
            The mediator can give the creator up to the whole deposit, {deposit} USDC, as soon as the term starts. You
            cannot appeal.
          </li>
        </ul>
      </div>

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
              : 'Paste the address you and the creator agreed on. Someone only the creator knows could side with them. The button unlocks when it matches this licence.'}
          </small>
        )}
      </div>

      {needsVideo && (
        <label className="field">
          <span className="label">Link to the upload on your YouTube channel</span>
          <input name="video" required placeholder="https://youtu.be/…" />
          <small>Public or unlisted. To close the licence later, delete it or make it private.</small>
        </label>
      )}
      <button className="button" disabled={actions.busy || !matches}>
        Accept and lock {usdc(terms.fee + terms.deposit)} USDC
      </button>
    </form>
  );
}
