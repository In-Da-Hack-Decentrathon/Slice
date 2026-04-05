use anchor_lang::prelude::*;

pub const NOTARY_ROUND_SEED: &[u8] = b"notary_round";

#[account]
pub struct NotaryRound {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub round_type: NotaryRoundType,
    pub required_votes: u8,
    pub approve_votes_weighted: u64,
    pub reject_votes_weighted: u64,
    pub vote_count: u8,
    pub quorum_bps: u16,
    pub is_finalized: bool,
    pub deadline: i64,
    pub finalized_at: i64,
    pub bump: u8,
}

impl NotaryRound {
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 1 + 8 + 8 + 1 + 2 + 1 + 8 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum NotaryRoundType {
    PreCheck = 0,
    PostCheck = 1,
}
