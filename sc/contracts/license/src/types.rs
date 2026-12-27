use crate::proof::ProofRules;
use soroban_sdk::{contracterror, contracttype, Address, String};

/// Surfaces a licence can cover. Stored as a bitmask in `Terms::platforms`.
pub const PLATFORM_YOUTUBE: u32 = 1;
pub const PLATFORM_META: u32 = 2;
pub const PLATFORM_TIKTOK: u32 = 4;
pub const PLATFORM_ALL: u32 = PLATFORM_YOUTUBE | PLATFORM_META | PLATFORM_TIKTOK;

/// What the creator offers. Fixed once the offer exists.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Terms {
    pub title: String,
    pub platforms: u32,
    /// Paid to the creator, streamed over the term.
    pub fee: i128,
    /// Locked by the brand. Overtime and penalties can never exceed it.
    pub deposit: i128,
    /// Overtime charged per `period_secs` once the term is over.
    pub overtime_rate: i128,
    pub period_secs: u64,
    pub term_secs: u64,
    /// How long a closing can be contested before the money is split.
    pub challenge_secs: u64,
    /// How long the mediator has to rule before the closing stands.
    pub mediation_secs: u64,
    pub mediator: Address,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Status {
    Offered = 0,
    Funded = 1,
    Active = 2,
    Settled = 3,
    Cancelled = 4,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Licence {
    pub creator: Address,
    pub brand: Option<Address>,
    pub terms: Terms,
    /// YouTube id of the upload on the brand's channel. Empty when the
    /// licence does not cover YouTube.
    pub video_id: String,
    pub status: Status,
    pub starts_at: u64,
    pub ends_at: u64,
    /// Set while the meter is stopped. `None` means it is running.
    pub closed_at: Option<u64>,
    /// Last time the meter was started or restarted. Older proofs are stale.
    pub running_since: u64,
    /// Set while a dispute waits for the mediator.
    pub disputed_at: Option<u64>,
    /// Link to what the creator found, for the mediator to open.
    pub evidence: String,
    /// A closing can be contested once; reset when the meter restarts.
    pub closing_contested: bool,
    pub penalty: i128,
    /// Gross amount already paid out of the creator's side.
    pub withdrawn: i128,
}

/// Live split of the locked money at the current ledger time.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Balance {
    pub fee_earned: i128,
    pub overtime: i128,
    pub penalty: i128,
    /// Gross amount the creator can withdraw now.
    pub withdrawable: i128,
    /// What would go back to the brand if the licence were settled now.
    pub refundable: i128,
    /// Earliest settlement time. `None` while the meter is running.
    pub settles_at: Option<u64>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub token: Address,
    pub treasury: Address,
    /// Platform cut of creator payouts, in basis points.
    pub fee_bps: u32,
    pub proof_rules: ProofRules,
}

#[contracttype]
pub enum DataKey {
    Config,
    Count,
    PlatformFees,
    Licence(u32),
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    /// This licence does not exist.
    NotFound = 1,
    /// This step is not possible at the licence's current stage.
    WrongStatus = 2,
    /// The terms are incomplete or out of range.
    InvalidTerms = 3,
    /// That is not a valid YouTube video id for this licence.
    InvalidVideo = 4,
    /// Creator, brand and mediator must be three different accounts.
    PartiesMustDiffer = 6,
    /// There is nothing to withdraw yet.
    NothingToWithdraw = 7,
    /// The meter is already stopped.
    AlreadyClosed = 8,
    /// The meter is still running.
    NotClosed = 9,
    /// It is too early to settle.
    TooEarly = 10,
    /// A dispute is waiting for the mediator.
    DisputeOpen = 11,
    /// There is no open dispute.
    NoDispute = 12,
    /// The time to contest this closing is over.
    ContestWindowOver = 13,
    /// This closing was already contested once.
    AlreadyContested = 14,
    /// The penalty must fit in the deposit that is left.
    InvalidPenalty = 15,
    /// Evidence must be between 1 and 300 characters.
    InvalidEvidence = 16,
    /// The contract configuration is out of range.
    InvalidConfig = 17,
    /// The proof is not signed for this video and state.
    InvalidProof = 18,
    /// The proof is too old.
    StaleProof = 19,
    /// A YouTube proof cannot close or reopen this licence.
    ProofNotApplicable = 20,
}
