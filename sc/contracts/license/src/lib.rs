#![no_std]
use soroban_sdk::{contract, contractimpl, Env};

#[contract]
pub struct License;

#[contractimpl]
impl License {
    pub fn version(_env: Env) -> u32 {
        1
    }
}
