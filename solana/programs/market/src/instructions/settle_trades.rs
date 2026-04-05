use anchor_lang::prelude::*;

use crate::error::MarketError;
use crate::state::market_config::{MarketConfig, MARKET_CONFIG_SEED};
use crate::state::settlement_batch::{SettlementBatch, SETTLEMENT_SEED};

#[derive(Accounts)]
#[instruction(fraction_mint: Pubkey, batch_id: [u8; 32])]
pub struct SettleTrades<'info> {
    #[account(
        init,
        payer = settlement_authority,
        space = SettlementBatch::SPACE,
        seeds = [SETTLEMENT_SEED, fraction_mint.as_ref(), &batch_id],
        bump,
    )]
    pub batch: Account<'info, SettlementBatch>,

    #[account(
        mut,
        seeds = [MARKET_CONFIG_SEED, fraction_mint.as_ref()],
        bump = config.bump,
        constraint = config.is_active @ MarketError::MarketNotActive,
        constraint = settlement_authority.key() == config.settlement_authority @ MarketError::NotSettlementAuthority,
    )]
    pub config: Account<'info, MarketConfig>,

    #[account(mut)]
    pub settlement_authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
