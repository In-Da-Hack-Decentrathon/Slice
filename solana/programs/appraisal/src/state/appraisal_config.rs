use anchor_lang::prelude::*;

pub const APPRAISAL_CONFIG_SEED: &[u8] = b"appraisal_config";

#[account]
pub struct AppraisalConfig {
    pub version: u8,
    pub authority: Pubkey,
    pub min_stake_lamports: u64,
    pub outlier_threshold_bps: u16,
    pub slash_rate_bps: u16,
    pub reveal_window_seconds: i64,
    pub bump: u8,
}

impl AppraisalConfig {
    pub const SPACE: usize = 8 + 1 + 32 + 8 + 2 + 2 + 8 + 1;
}
