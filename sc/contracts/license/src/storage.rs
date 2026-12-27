use soroban_sdk::Env;

use crate::types::{Config, DataKey, Error, Licence};

const DAY_IN_LEDGERS: u32 = 17_280;
const RENEW_BELOW: u32 = 30 * DAY_IN_LEDGERS;
const RENEW_TO: u32 = 120 * DAY_IN_LEDGERS;

fn renew_instance(env: &Env) {
    env.storage().instance().extend_ttl(RENEW_BELOW, RENEW_TO);
}

pub fn set_config(env: &Env, config: &Config) {
    env.storage().instance().set(&DataKey::Config, config);
}

pub fn config(env: &Env) -> Config {
    env.storage().instance().get(&DataKey::Config).unwrap()
}

pub fn count(env: &Env) -> u32 {
    env.storage().instance().get(&DataKey::Count).unwrap_or(0)
}

/// Reserves the next licence id. Ids start at 1.
pub fn next_id(env: &Env) -> u32 {
    let id = count(env) + 1;
    env.storage().instance().set(&DataKey::Count, &id);
    id
}

pub fn platform_fees(env: &Env) -> i128 {
    env.storage()
        .instance()
        .get(&DataKey::PlatformFees)
        .unwrap_or(0)
}

pub fn set_platform_fees(env: &Env, amount: i128) {
    env.storage()
        .instance()
        .set(&DataKey::PlatformFees, &amount);
}

pub fn licence(env: &Env, id: u32) -> Result<Licence, Error> {
    env.storage()
        .persistent()
        .get(&DataKey::Licence(id))
        .ok_or(Error::NotFound)
}

pub fn save(env: &Env, id: u32, licence: &Licence) {
    let key = DataKey::Licence(id);
    env.storage().persistent().set(&key, licence);
    env.storage()
        .persistent()
        .extend_ttl(&key, RENEW_BELOW, RENEW_TO);
    renew_instance(env);
}
