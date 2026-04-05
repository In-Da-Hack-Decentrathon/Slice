use anchor_lang::prelude::*;

pub const DEPOSIT_SEED: &[u8] = b"deposit";

#[account]
pub struct InvestorDeposit {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub investor: Pubkey,
    pub amount: u64,
    pub tokens_owed: u64,
    pub is_claimed: bool,
    pub is_refunded: bool,
    pub deposited_at: i64,
    pub bump: u8,
}

impl InvestorDeposit {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 8 + 8 + 1 + 1 + 8 + 1;
}
