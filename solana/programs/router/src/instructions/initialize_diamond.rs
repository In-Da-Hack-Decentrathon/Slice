use anchor_lang::prelude::*;

use crate::state::diamond_config::{DiamondConfig, DIAMOND_CONFIG_SEED};

#[derive(Accounts)]
pub struct InitializeDiamond<'info> {
    #[account(
        init,
        payer = authority,
        space = DiamondConfig::SPACE,
        seeds = [DIAMOND_CONFIG_SEED],
        bump,
    )]
    pub config: Account<'info, DiamondConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
