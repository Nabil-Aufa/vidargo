//! Checks a Reclaim attestor's signature over what YouTube answered.
//!
//! The caller never supplies the request text. The contract rebuilds it from
//! its own template and the licensed video id, so a valid signature about any
//! other video, URL or match rule does not verify here.

use soroban_sdk::{contracttype, Bytes, BytesN, Env, String};

use crate::types::Error;

/// Proofs older than this are refused.
pub const MAX_AGE_SECS: u64 = 600;
/// Attestor and ledger clocks may differ slightly.
const MAX_SKEW_SECS: u64 = 60;

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum VideoState {
    Live = 0,
    Gone = 1,
}

/// The signed request, split around the video id.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Template {
    pub before_id: Bytes,
    pub after_id: Bytes,
}

/// Which attestor is trusted, and what it must have checked.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ProofRules {
    /// Ethereum-style address of the attestor's signing key.
    pub attestor: BytesN<20>,
    pub live: Template,
    pub gone: Template,
}

/// The parts of a Reclaim claim that vary between proofs.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Claim {
    /// `0x` address of whoever requested the proof. Part of the signed text.
    pub owner: Bytes,
    pub context: Bytes,
    pub timestamp: u64,
    pub signature: BytesN<64>,
    pub recovery_id: u32,
}

pub fn verify(
    env: &Env,
    rules: &ProofRules,
    video_id: &String,
    state: VideoState,
    claim: &Claim,
) -> Result<(), Error> {
    let now = env.ledger().timestamp();
    if claim.timestamp > now + MAX_SKEW_SECS || claim.timestamp + MAX_AGE_SECS < now {
        return Err(Error::StaleProof);
    }
    if claim.recovery_id > 1 {
        return Err(Error::InvalidProof);
    }
    let template = match state {
        VideoState::Live => &rules.live,
        VideoState::Gone => &rules.gone,
    };
    let digest = env
        .crypto()
        .keccak256(&signed_message(env, template, video_id, claim));
    let key = env
        .crypto()
        .secp256k1_recover(&digest, &claim.signature, claim.recovery_id);
    if address_of(env, &key) == rules.attestor {
        Ok(())
    } else {
        Err(Error::InvalidProof)
    }
}

/// Reclaim signs `identifier \n owner \n timestamp \n epoch` as an Ethereum
/// personal message, where the identifier hashes provider, request and context.
fn signed_message(env: &Env, template: &Template, video_id: &String, claim: &Claim) -> Bytes {
    let mut request = Bytes::from_slice(env, b"http\n");
    request.append(&template.before_id);
    request.append(&video_id.to_bytes());
    request.append(&template.after_id);
    request.append(&Bytes::from_slice(env, b"\n"));
    request.append(&claim.context);
    let identifier = env.crypto().keccak256(&request).to_bytes();

    let mut text = Bytes::from_slice(env, b"0x");
    append_hex(&mut text, &identifier);
    text.append(&Bytes::from_slice(env, b"\n"));
    text.append(&claim.owner);
    text.append(&Bytes::from_slice(env, b"\n"));
    append_decimal(&mut text, claim.timestamp);
    text.append(&Bytes::from_slice(env, b"\n1"));

    let mut message = Bytes::from_slice(env, b"\x19Ethereum Signed Message:\n");
    append_decimal(&mut message, text.len() as u64);
    message.append(&text);
    message
}

fn address_of(env: &Env, public_key: &BytesN<65>) -> BytesN<20> {
    let point = Bytes::from(public_key.clone()).slice(1..);
    let hash = env.crypto().keccak256(&point).to_array();
    let mut address = [0u8; 20];
    address.copy_from_slice(&hash[12..]);
    BytesN::from_array(env, &address)
}

fn append_hex(out: &mut Bytes, value: &BytesN<32>) {
    const DIGITS: &[u8; 16] = b"0123456789abcdef";
    for byte in value.to_array() {
        out.push_back(DIGITS[(byte >> 4) as usize]);
        out.push_back(DIGITS[(byte & 15) as usize]);
    }
}

fn append_decimal(out: &mut Bytes, mut value: u64) {
    let mut digits = [0u8; 20];
    let mut start = digits.len();
    loop {
        start -= 1;
        digits[start] = b'0' + (value % 10) as u8;
        value /= 10;
        if value == 0 {
            break;
        }
    }
    out.extend_from_slice(&digits[start..]);
}
