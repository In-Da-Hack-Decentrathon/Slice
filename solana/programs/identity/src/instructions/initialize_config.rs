use anchor_lang::prelude::*;

use crate::state::identity_config::{IdentityConfig, IDENTITY_CONFIG_SEED};

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(
        init,
        payer = authority,
        space = IdentityConfig::SPACE,
        seeds = [IDENTITY_CONFIG_SEED],
        bump,
    )]
    pub config: Account<'info, IdentityConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
