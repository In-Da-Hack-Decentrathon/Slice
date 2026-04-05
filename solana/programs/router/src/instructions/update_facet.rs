use anchor_lang::prelude::*;

use crate::state::diamond_config::{DiamondConfig, DIAMOND_CONFIG_SEED};

#[derive(Accounts)]
pub struct UpdateFacet<'info> {
    #[account(
        mut,
        seeds = [DIAMOND_CONFIG_SEED],
        bump = config.bump,
        has_one = authority,
    )]
    pub config: Account<'info, DiamondConfig>,

    pub authority: Signer<'info>,
}
