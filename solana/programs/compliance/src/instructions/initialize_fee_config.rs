use anchor_lang::prelude::*;

use crate::state::fee_config::{FeeConfig, FEE_CONFIG_SEED};

#[derive(Accounts)]
pub struct InitializeFeeConfig<'info> {
    #[account(
        init,
        payer = authority,
        space = FeeConfig::SPACE,
        seeds = [FEE_CONFIG_SEED],
        bump,
    )]
    pub config: Account<'info, FeeConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
