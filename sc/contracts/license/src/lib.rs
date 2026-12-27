#![no_std]
//! Licences for creator videos, with a meter that keeps charging the brand's
//! deposit after the term until the video is taken down.

mod events;
mod math;
mod storage;
mod types;

#[cfg(test)]
mod test;

use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, Env, String};

pub use types::*;

const MAX_AMOUNT: i128 = 1_000_000_000_000_000_000;
const MAX_TERM_SECS: u64 = 2 * 365 * 86_400;
const MAX_WINDOW_SECS: u64 = 60 * 86_400;
const MAX_FEE_BPS: u32 = 1_000;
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
