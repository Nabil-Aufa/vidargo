extern crate std;

use soroban_sdk::{
    testutils::{Address as _, IssuerFlags, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env, String,
};

use crate::*;

const USDC: i128 = 10_000_000;
const DAY: u64 = 86_400;
const T0: u64 = 1_800_000_000;

struct World<'a> {
    env: Env,
    app: LicenceMeterClient<'a>,
    usdc: TokenClient<'a>,
    creator: Address,
    brand: Address,
    mediator: Address,
    treasury: Address,
}

fn world<'a>() -> World<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(T0);
    let sac = env.register_stellar_asset_contract_v2(Address::generate(&env));
    // Lets a test freeze an account, as a real issuer could.
    sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    let treasury = Address::generate(&env);
    let config = Config {
        token: sac.address(),
        treasury: treasury.clone(),
        fee_bps: 100,
        proof_rules: proofs::rules(&env),
    };
    let id = env.register(LicenceMeter, (config,));
    let brand = Address::generate(&env);
    StellarAssetClient::new(&env, &sac.address()).mint(&brand, &(1_000 * USDC));
    World {
        app: LicenceMeterClient::new(&env, &id),
        usdc: TokenClient::new(&env, &sac.address()),
        creator: Address::generate(&env),
        mediator: Address::generate(&env),
        brand,
        treasury,
        env,
    }
}

impl World<'_> {
    /// 100 USDC for 30 days, 50 deposit, 5 per day overtime.
    fn terms(&self) -> Terms {
        Terms {
            title: self.text("Serum review, 30s"),
            platforms: PLATFORM_YOUTUBE,
            fee: 100 * USDC,
            deposit: 50 * USDC,
            overtime_rate: 5 * USDC,
            period_secs: DAY,
            term_secs: 30 * DAY,
            challenge_secs: 3 * DAY,
            mediation_secs: 7 * DAY,
            mediator: self.mediator.clone(),
        }
    }

    fn text(&self, value: &str) -> String {
        String::from_str(&self.env, value)
    }

    fn day(&self, day: u64) {
        self.env.ledger().set_timestamp(T0 + day * DAY);
    }

    fn funded(&self) -> u32 {
        let id = self.app.offer(&self.creator, &self.terms());
        self.app.fund(&id, &self.brand, &self.text("jNQXAC9IVRw"));
        id
    }

    fn active(&self) -> u32 {
        let id = self.funded();
        self.app.start(&id);
        id
    }
}

/// Net amount after the 1% platform cut.
fn net(gross: i128) -> i128 {
    gross - gross / 100
}

mod agreeing;
mod authorization;
mod closing;
mod disputes;
mod meter;
mod proofs;
mod settlement;
