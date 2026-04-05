use anchor_lang::prelude::*;

pub const MARKET_CONFIG_SEED: &[u8] = b"market_config";

#[account]
pub struct MarketConfig {
    pub version: u8,
    pub fraction_mint: Pubkey,
    pub asset_id: [u8; 32],
    pub quote_mint: Pubkey,
    pub settlement_authority: Pubkey,
    pub is_active: bool,
    pub total_volume: u64,
    pub trade_count: u64,
    pub last_trade_price: u64,
    pub last_trade_at: i64,
    pub bump: u8,
}

impl MarketConfig {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 32 + 32 + 1 + 8 + 8 + 8 + 8 + 1;
}
