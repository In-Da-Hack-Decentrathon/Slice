use anchor_lang::prelude::*;

pub const BUYOUT_SEED: &[u8] = b"buyout";

#[account]
pub struct BuyoutAuction {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub buyout_id: [u8; 32],
    pub proposer: Pubkey,
    pub offer_per_token: u64,
    pub total_offer: u64,
    pub deposit: u64,
    pub payment_mint: Pubkey,
    pub vote_deadline: i64,
    pub accept_votes_weighted: u64,
    pub reject_votes_weighted: u64,
    pub quorum_bps: u16,
    pub status: BuyoutStatus,
    pub created_at: i64,
    pub bump: u8,
}

impl BuyoutAuction {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 32 + 8 + 8 + 8 + 32 + 8 + 8 + 8 + 2 + 1 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum BuyoutStatus {
    Proposed = 0,
    Accepted = 1,
    Rejected = 2,
    Executed = 3,
    Expired = 4,
}
