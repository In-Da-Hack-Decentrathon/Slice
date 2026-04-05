use anchor_lang::prelude::*;

use crate::state::market_config::{MarketConfig, MARKET_CONFIG_SEED};

#[derive(Accounts)]
#[instruction(fraction_mint: Pubkey)]
pub struct InitializeMarket<'info> {
    #[account(
        init,
        payer = authority,
        space = MarketConfig::SPACE,
        seeds = [MARKET_CONFIG_SEED, fraction_mint.as_ref()],
        bump,
    )]
    pub config: Account<'info, MarketConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
