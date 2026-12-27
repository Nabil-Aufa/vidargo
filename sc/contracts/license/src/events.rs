use soroban_sdk::{contractevent, Address, String};

#[contractevent]
pub struct Offered {
    #[topic]
    pub id: u32,
    pub creator: Address,
}

#[contractevent]
pub struct Funded {
    #[topic]
    pub id: u32,
    pub brand: Address,
    pub video_id: String,
}

#[contractevent]
pub struct Cancelled {
    #[topic]
    pub id: u32,
}

#[contractevent]
pub struct Started {
    #[topic]
    pub id: u32,
    pub ends_at: u64,
}

#[contractevent]
pub struct Withdrawn {
    #[topic]
    pub id: u32,
    pub to_creator: i128,
    pub platform_fee: i128,
}

#[contractevent]
pub struct Closed {
    #[topic]
    pub id: u32,
    pub closed_at: u64,
}

#[contractevent]
pub struct Reopened {
    #[topic]
    pub id: u32,
}

#[contractevent]
pub struct Disputed {
    #[topic]
    pub id: u32,
    pub evidence: String,
}

#[contractevent]
pub struct Resolved {
    #[topic]
    pub id: u32,
    pub still_in_use: bool,
    pub penalty: i128,
}

#[contractevent]
pub struct Settled {
    #[topic]
    pub id: u32,
    pub to_creator: i128,
    pub to_brand: i128,
}
