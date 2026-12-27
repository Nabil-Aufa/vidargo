//! Pure money rules. Everything the contract pays out is derived from here.

use crate::types::{Balance, Licence, Status, Terms};

/// Fee earned so far: linear over the term, rounded down.
pub fn fee_earned(terms: &Terms, starts_at: u64, now: u64) -> i128 {
    let elapsed = now.saturating_sub(starts_at).min(terms.term_secs);
    terms.fee * elapsed as i128 / terms.term_secs as i128
}

/// Overtime owed for running past `ends_at`, before the deposit cap.
pub fn overtime_uncapped(terms: &Terms, ends_at: u64, stop: u64) -> i128 {
    let late = stop.saturating_sub(ends_at);
    terms.overtime_rate * late as i128 / terms.period_secs as i128
}

/// Earliest settlement: the contest window must pass, and never before the
/// paid term is over, so a brand cannot settle early and keep using the video.
pub fn settles_at(licence: &Licence) -> Option<u64> {
    licence
        .closed_at
        .map(|closed| (closed + licence.terms.challenge_secs).max(licence.ends_at))
}

/// A dispute the mediator ignored past the deadline no longer blocks anything.
pub fn dispute_is_open(licence: &Licence, now: u64) -> bool {
    licence
        .disputed_at
        .is_some_and(|opened| now < opened + licence.terms.mediation_secs)
}

pub fn balance(licence: &Licence, now: u64) -> Balance {
    let started = matches!(licence.status, Status::Active | Status::Settled);
    if !started {
        return Balance {
            fee_earned: 0,
            overtime: 0,
            penalty: 0,
            withdrawable: 0,
            refundable: 0,
            settles_at: None,
        };
    }
    let terms = &licence.terms;
    let fee_earned = fee_earned(terms, licence.starts_at, now);
    // Penalties take priority; overtime uses whatever deposit is left.
    let stop = licence.closed_at.unwrap_or(now);
    let overtime =
        overtime_uncapped(terms, licence.ends_at, stop).min(terms.deposit - licence.penalty);
    let owed = fee_earned + overtime + licence.penalty;
    Balance {
        fee_earned,
        overtime,
        penalty: licence.penalty,
        withdrawable: owed - licence.withdrawn,
        refundable: if licence.status == Status::Settled {
            0
        } else {
            terms.deposit - overtime - licence.penalty
        },
        settles_at: settles_at(licence),
    }
}
