use anchor_lang::prelude::*;

pub const APPRAISAL_COMMIT_SEED: &[u8] = b"appraisal_commit";

#[account]
pub struct AppraisalCommit {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub appraiser: Pubkey,
    pub commitment_hash: [u8; 32],
    pub stake_lamports: u64,
    pub revealed_price: u64,
    pub revealed_min_holders: u8,
    pub is_revealed: bool,
    pub is_slashed: bool,
    pub committed_at: i64,
    pub revealed_at: i64,
    pub bump: u8,
}

impl AppraisalCommit {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 32 + 8 + 8 + 1 + 1 + 1 + 8 + 8 + 1;
}
