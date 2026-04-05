use anchor_lang::prelude::*;

use crate::state::market_config::{MarketConfig, MARKET_CONFIG_SEED};

#[derive(Accounts)]
#[instruction(fraction_mint: Pubkey)]
pub struct PauseMarket<'info> {
    #[account(
        mut,
        seeds = [MARKET_CONFIG_SEED, fraction_mint.as_ref()],
        bump = config.bump,
        constraint = authority.key() == config.settlement_authority @ crate::error::MarketError::NotSettlementAuthority,
    )]
    pub config: Account<'info, MarketConfig>,

    pub authority: Signer<'info>,
}
