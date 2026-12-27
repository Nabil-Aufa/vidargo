#![no_std]
//! Licences for creator videos, with a meter that keeps charging the brand's
//! deposit after the term until the video is taken down.

mod events;
mod math;
mod proof;
mod storage;
mod types;

#[cfg(test)]
mod test;

use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, Env, String};

pub use proof::{Claim, ProofRules, Template, VideoState};
pub use types::*;

const MAX_AMOUNT: i128 = 1_000_000_000_000_000_000;
const MAX_TERM_SECS: u64 = 2 * 365 * 86_400;
const MAX_WINDOW_SECS: u64 = 60 * 86_400;
const MAX_FEE_BPS: u32 = 1_000;
const MAX_EVIDENCE_LEN: u32 = 300;
const YOUTUBE_ID_LEN: u32 = 11;

#[contract]
pub struct LicenceMeter;

#[contractimpl]
impl LicenceMeter {
    pub fn __constructor(env: Env, config: Config) -> Result<(), Error> {
        if config.fee_bps > MAX_FEE_BPS {
            return Err(Error::InvalidConfig);
        }
        storage::set_config(&env, &config);
        Ok(())
    }

    // --- agreeing on a licence ---

    /// Creator publishes terms. Whoever funds them first becomes the brand.
    pub fn offer(env: Env, creator: Address, terms: Terms) -> Result<u32, Error> {
        creator.require_auth();
        check_terms(&terms)?;
        if creator == terms.mediator {
            return Err(Error::PartiesMustDiffer);
        }
        let id = storage::next_id(&env);
        let licence = Licence {
            creator: creator.clone(),
            brand: None,
            terms,
            video_id: String::from_str(&env, ""),
            status: Status::Offered,
            starts_at: 0,
            ends_at: 0,
            closed_at: None,
            running_since: 0,
            disputed_at: None,
            evidence: String::from_str(&env, ""),
            closing_contested: false,
            penalty: 0,
            withdrawn: 0,
        };
        storage::save(&env, id, &licence);
        events::Offered { id, creator }.publish(&env);
        Ok(id)
    }

    /// Brand accepts the terms, names its upload and locks fee plus deposit.
    pub fn fund(env: Env, id: u32, brand: Address, video_id: String) -> Result<(), Error> {
        brand.require_auth();
        let mut licence = in_status(&env, id, Status::Offered)?;
        if brand == licence.creator || brand == licence.terms.mediator {
            return Err(Error::PartiesMustDiffer);
        }
        let covers_youtube = licence.terms.platforms & PLATFORM_YOUTUBE != 0;
        check_video(&video_id, covers_youtube)?;

        let locked = licence.terms.fee + licence.terms.deposit;
        licence.brand = Some(brand.clone());
        licence.video_id = video_id.clone();
        licence.status = Status::Funded;
        storage::save(&env, id, &licence);
        token(&env).transfer(&brand, env.current_contract_address(), &locked);
        events::Funded {
            id,
            brand,
            video_id,
        }
        .publish(&env);
        Ok(())
    }

    /// Creator confirms the named upload is really their video. The term
    /// starts here, so a brand cannot register a decoy.
    pub fn start(env: Env, id: u32) -> Result<(), Error> {
        let mut licence = in_status(&env, id, Status::Funded)?;
        licence.creator.require_auth();
        let now = env.ledger().timestamp();
        licence.status = Status::Active;
        licence.starts_at = now;
        licence.running_since = now;
        licence.ends_at = now + licence.terms.term_secs;
        storage::save(&env, id, &licence);
        events::Started {
            id,
            ends_at: licence.ends_at,
        }
        .publish(&env);
        Ok(())
    }

    /// Either side can walk away before the term starts. Locked money goes
    /// back to the brand in full.
    pub fn cancel(env: Env, id: u32, caller: Address) -> Result<(), Error> {
        caller.require_auth();
        let mut licence = storage::licence(&env, id)?;
        let is_party = caller == licence.creator || Some(&caller) == licence.brand.as_ref();
        let not_started = matches!(licence.status, Status::Offered | Status::Funded);
        if !is_party || !not_started {
            return Err(Error::WrongStatus);
        }
        licence.status = Status::Cancelled;
        storage::save(&env, id, &licence);
        if let Some(brand) = &licence.brand {
            let locked = licence.terms.fee + licence.terms.deposit;
            token(&env).transfer(&env.current_contract_address(), brand, &locked);
        }
        events::Cancelled { id }.publish(&env);
        Ok(())
    }

    // --- while the licence runs ---

    /// Creator takes whatever has been earned so far.
    pub fn withdraw(env: Env, id: u32) -> Result<i128, Error> {
        let mut licence = storage::licence(&env, id)?;
        licence.creator.require_auth();
        let due = math::balance(&licence, env.ledger().timestamp()).withdrawable;
        if due <= 0 {
            return Err(Error::NothingToWithdraw);
        }
        licence.withdrawn += due;
        storage::save(&env, id, &licence);
        let (to_creator, platform_fee) = split_platform_fee(&env, due);
        storage::set_platform_fees(&env, storage::platform_fees(&env) + platform_fee);
        token(&env).transfer(
            &env.current_contract_address(),
            &licence.creator,
            &to_creator,
        );
        events::Withdrawn {
            id,
            to_creator,
            platform_fee,
        }
        .publish(&env);
        Ok(to_creator)
    }

    /// Brand states the video is down everywhere. Stops the meter and opens
    /// the contest window.
    pub fn report_down(env: Env, id: u32) -> Result<(), Error> {
        let mut licence = in_status(&env, id, Status::Active)?;
        licence
            .brand
            .as_ref()
            .ok_or(Error::WrongStatus)?
            .require_auth();
        close(&env, id, &mut licence)
    }

    /// Closes or reopens a licence from a signed YouTube answer. Anyone may
    /// submit one: the signature decides, not the sender.
    pub fn submit_proof(env: Env, id: u32, state: VideoState, claim: Claim) -> Result<(), Error> {
        let mut licence = in_status(&env, id, Status::Active)?;
        let platforms = licence.terms.platforms;
        // Evidence must be newer than the meter's last change, so an old
        // proof cannot undo what happened after it.
        let since = match state {
            // YouTube says nothing about copies on other platforms.
            VideoState::Gone if platforms != PLATFORM_YOUTUBE => {
                return Err(Error::ProofNotApplicable)
            }
            VideoState::Live if platforms & PLATFORM_YOUTUBE == 0 => {
                return Err(Error::ProofNotApplicable)
            }
            VideoState::Gone if licence.closed_at.is_some() => return Err(Error::AlreadyClosed),
            VideoState::Gone => licence.running_since,
            VideoState::Live => licence.closed_at.ok_or(Error::NotClosed)?,
        };
        if claim.timestamp <= since {
            return Err(Error::StaleProof);
        }
        let rules = storage::config(&env).proof_rules;
        proof::verify(&env, &rules, &licence.video_id, state, &claim)?;
        match state {
            VideoState::Gone => close(&env, id, &mut licence),
            VideoState::Live => {
                reopen(&env, id, &mut licence);
                storage::save(&env, id, &licence);
                Ok(())
            }
        }
    }

    /// Creator says the video is still used, or used somewhere the licence
    /// does not cover. Freezes settlement until the mediator rules.
    pub fn contest(env: Env, id: u32, evidence: String) -> Result<(), Error> {
        let mut licence = in_status(&env, id, Status::Active)?;
        licence.creator.require_auth();
        if !(1..=MAX_EVIDENCE_LEN).contains(&evidence.len()) {
            return Err(Error::InvalidEvidence);
        }
        let now = env.ledger().timestamp();
        if math::dispute_is_open(&licence, now) {
            return Err(Error::DisputeOpen);
        }
        if let Some(settles_at) = math::settles_at(&licence) {
            if licence.closing_contested {
                return Err(Error::AlreadyContested);
            }
            if now >= settles_at {
                return Err(Error::ContestWindowOver);
            }
            licence.closing_contested = true;
        }
        licence.disputed_at = Some(now);
        licence.evidence = evidence.clone();
        storage::save(&env, id, &licence);
        events::Disputed { id, evidence }.publish(&env);
        Ok(())
    }

    /// Mediator rules on the open dispute. `still_in_use` restarts the meter
    /// as if it had never stopped. `penalty` is paid from the deposit left.
    pub fn resolve(env: Env, id: u32, still_in_use: bool, penalty: i128) -> Result<(), Error> {
        let mut licence = in_status(&env, id, Status::Active)?;
        licence.terms.mediator.require_auth();
        let now = env.ledger().timestamp();
        if !math::dispute_is_open(&licence, now) {
            return Err(Error::NoDispute);
        }
        licence.disputed_at = None;
        if still_in_use && licence.closed_at.is_some() {
            reopen(&env, id, &mut licence);
        }
        if penalty < 0 || penalty > math::balance(&licence, now).refundable {
            return Err(Error::InvalidPenalty);
        }
        licence.penalty += penalty;
        storage::save(&env, id, &licence);
        events::Resolved {
            id,
            still_in_use,
            penalty,
        }
        .publish(&env);
        Ok(())
    }

    /// Splits the money. Anyone can call it once the contest window is over,
    /// or once overtime has used up the whole deposit.
    pub fn settle(env: Env, id: u32) -> Result<(), Error> {
        let mut licence = in_status(&env, id, Status::Active)?;
        let now = env.ledger().timestamp();
        if math::dispute_is_open(&licence, now) {
            return Err(Error::DisputeOpen);
        }
        let balance = math::balance(&licence, now);
        match balance.settles_at {
            Some(settles_at) if now < settles_at => return Err(Error::TooEarly),
            None if balance.refundable > 0 => return Err(Error::NotClosed),
            None if now < licence.ends_at => return Err(Error::TooEarly),
            _ => {}
        }

        licence.status = Status::Settled;
        licence.disputed_at = None;
        let this = env.current_contract_address();
        let (to_creator, platform_fee) = split_platform_fee(&env, balance.withdrawable);
        // A creator who cannot receive USDC right now must not block the
        // brand's refund. Their share stays available through `withdraw`.
        let paid = to_creator > 0
            && matches!(
                token(&env).try_transfer(&this, &licence.creator, &to_creator),
                Ok(Ok(()))
            );
        if paid {
            licence.withdrawn += balance.withdrawable;
            storage::set_platform_fees(&env, storage::platform_fees(&env) + platform_fee);
        }
        storage::save(&env, id, &licence);
        if let (Some(brand), true) = (&licence.brand, balance.refundable > 0) {
            token(&env).transfer(&this, brand, &balance.refundable);
        }
        events::Settled {
            id,
            to_creator: if paid { to_creator } else { 0 },
            to_brand: balance.refundable,
        }
        .publish(&env);
        Ok(())
    }

    /// Sends the collected platform cut to the treasury.
    pub fn collect_platform_fees(env: Env) -> Result<i128, Error> {
        let amount = storage::platform_fees(&env);
        if amount <= 0 {
            return Err(Error::NothingToWithdraw);
        }
        storage::set_platform_fees(&env, 0);
        let treasury = storage::config(&env).treasury;
        token(&env).transfer(&env.current_contract_address(), &treasury, &amount);
        Ok(amount)
    }

    // --- views ---

    pub fn licence(env: Env, id: u32) -> Result<Licence, Error> {
        storage::licence(&env, id)
    }

    pub fn balance(env: Env, id: u32) -> Result<Balance, Error> {
        let licence = storage::licence(&env, id)?;
        Ok(math::balance(&licence, env.ledger().timestamp()))
    }

    pub fn count(env: Env) -> u32 {
        storage::count(&env)
    }

    pub fn config(env: Env) -> Config {
        storage::config(&env)
    }
}

fn token(env: &Env) -> TokenClient<'_> {
    TokenClient::new(env, &storage::config(env).token)
}

fn in_status(env: &Env, id: u32, status: Status) -> Result<Licence, Error> {
    let licence = storage::licence(env, id)?;
    if licence.status != status {
        return Err(Error::WrongStatus);
    }
    Ok(licence)
}

/// Stops the meter at the current ledger time.
fn close(env: &Env, id: u32, licence: &mut Licence) -> Result<(), Error> {
    if licence.closed_at.is_some() {
        return Err(Error::AlreadyClosed);
    }
    let closed_at = env.ledger().timestamp();
    licence.closed_at = Some(closed_at);
    licence.closing_contested = false;
    storage::save(env, id, licence);
    events::Closed { id, closed_at }.publish(env);
    Ok(())
}

/// Restarts the meter as if it had never stopped. Caller saves the licence.
fn reopen(env: &Env, id: u32, licence: &mut Licence) {
    licence.closed_at = None;
    licence.closing_contested = false;
    licence.running_since = env.ledger().timestamp();
    events::Reopened { id }.publish(env);
}

/// Splits a gross payout into the creator's part and the platform cut.
fn split_platform_fee(env: &Env, gross: i128) -> (i128, i128) {
    let cut = gross * storage::config(env).fee_bps as i128 / 10_000;
    (gross - cut, cut)
}

fn check_terms(terms: &Terms) -> Result<(), Error> {
    let amount_ok = |amount: i128| amount > 0 && amount <= MAX_AMOUNT;
    let window_ok = |secs: u64| secs > 0 && secs <= MAX_WINDOW_SECS;
    let ok = (1..=80).contains(&terms.title.len())
        && terms.platforms != 0
        && terms.platforms & !PLATFORM_ALL == 0
        && amount_ok(terms.fee)
        && amount_ok(terms.deposit)
        && amount_ok(terms.overtime_rate)
        && terms.overtime_rate <= terms.deposit
        && window_ok(terms.period_secs)
        && window_ok(terms.challenge_secs)
        && window_ok(terms.mediation_secs)
        && terms.term_secs > 0
        && terms.term_secs <= MAX_TERM_SECS;
    if ok {
        Ok(())
    } else {
        Err(Error::InvalidTerms)
    }
}

/// YouTube ids are 11 characters of `A-Za-z0-9_-`. Checked strictly because
/// the id is later compared with the URL inside a proof.
fn check_video(video_id: &String, covers_youtube: bool) -> Result<(), Error> {
    if !covers_youtube {
        return if video_id.is_empty() {
            Ok(())
        } else {
            Err(Error::InvalidVideo)
        };
    }
    if video_id.len() != YOUTUBE_ID_LEN {
        return Err(Error::InvalidVideo);
    }
    let mut id = [0u8; YOUTUBE_ID_LEN as usize];
    video_id.copy_into_slice(&mut id);
    let valid = id
        .iter()
        .all(|c| c.is_ascii_alphanumeric() || *c == b'_' || *c == b'-');
    if valid {
        Ok(())
    } else {
        Err(Error::InvalidVideo)
    }
}
