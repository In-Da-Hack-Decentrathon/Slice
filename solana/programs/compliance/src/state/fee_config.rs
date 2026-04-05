use anchor_lang::prelude::*;

pub const FEE_CONFIG_SEED: &[u8] = b"fee_config";

#[account]
pub struct FeeConfig {
    pub version: u8,
    pub authority: Pubkey,
    pub min_appraiser_fee: u64,
    pub min_lawyer_fee: u64,
    pub min_notary_fee_pool: u64,
    pub appraiser_pct_bps: u16,
    pub lawyer_pct_bps: u16,
    pub platform_pct_bps: u16,
    pub platform_treasury: Pubkey,
    pub bump: u8,
}

impl FeeConfig {
    pub const SPACE: usize = 8 + 1 + 32 + 8 + 8 + 8 + 2 + 2 + 2 + 32 + 1;
}
