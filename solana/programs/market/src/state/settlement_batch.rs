use anchor_lang::prelude::*;

pub const SETTLEMENT_SEED: &[u8] = b"settlement";

#[account]
pub struct SettlementBatch {
    pub version: u8,
    pub fraction_mint: Pubkey,
    pub batch_id: [u8; 32],
    pub trades_count: u16,
    pub total_volume: u64,
    pub settled_at: i64,
    pub status: SettlementStatus,
    pub bump: u8,
}

impl SettlementBatch {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 2 + 8 + 8 + 1 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum SettlementStatus {
    Pending = 0,
    Settled = 1,
    Failed = 2,
}
