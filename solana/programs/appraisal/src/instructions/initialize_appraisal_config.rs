use anchor_lang::prelude::*;

use crate::state::appraisal_config::{AppraisalConfig, APPRAISAL_CONFIG_SEED};

#[derive(Accounts)]
pub struct InitializeAppraisalConfig<'info> {
    #[account(
        init,
        payer = authority,
        space = AppraisalConfig::SPACE,
        seeds = [APPRAISAL_CONFIG_SEED],
        bump,
    )]
    pub config: Account<'info, AppraisalConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
