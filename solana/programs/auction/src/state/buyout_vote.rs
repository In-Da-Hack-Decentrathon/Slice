use anchor_lang::prelude::*;

pub const BUYOUT_VOTE_SEED: &[u8] = b"buyout_vote";

#[account]
pub struct BuyoutVote {
    pub version: u8,
    pub buyout_id: [u8; 32],
    pub voter: Pubkey,
    pub token_weight: u64,
    pub vote_weight: u64,
    pub approve: bool,
    pub voted_at: i64,
    pub bump: u8,
}

impl BuyoutVote {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 8 + 8 + 1 + 8 + 1;
}
