use anchor_lang::prelude::*;

pub const LEGAL_TASK_SEED: &[u8] = b"legal_task";
pub const LEGAL_DEADLINE_SECONDS: i64 = 30 * 24 * 60 * 60; // 30 days

#[account]
pub struct LegalTask {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub lawyer: Option<Pubkey>,
    pub claimed_at: i64,
    pub deadline: i64,
    pub spv_document_hash: Option<[u8; 32]>,
    pub status: LegalTaskStatus,
    pub bump: u8,
}

impl LegalTask {
    pub const SPACE: usize = 8 + 1 + 32 + 33 + 8 + 8 + 33 + 1 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum LegalTaskStatus {
    Available = 0,
    Claimed = 1,
    Completed = 2,
    Expired = 3,
}
