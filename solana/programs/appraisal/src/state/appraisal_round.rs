use anchor_lang::prelude::*;

pub const APPRAISAL_ROUND_SEED: &[u8] = b"appraisal_round";
pub const MAX_APPRAISERS: u8 = 11;

#[account]
pub struct AppraisalRound {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub status: AppraisalRoundStatus,
    pub required_appraisals: u8,
    pub commit_count: u8,
    pub reveal_count: u8,
    pub commit_deadline: i64,
    pub reveal_deadline: i64,
    pub median_price: u64,
    pub min_fraction_holders: u8,
    pub finalized_at: i64,
    pub bump: u8,
}

impl AppraisalRound {
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 1 + 1 + 1 + 8 + 8 + 8 + 1 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum AppraisalRoundStatus {
    CommitPhase = 0,
    RevealPhase = 1,
    Finalized = 2,
    Failed = 3,
}
