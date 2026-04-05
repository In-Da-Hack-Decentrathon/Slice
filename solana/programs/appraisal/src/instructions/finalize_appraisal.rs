use anchor_lang::prelude::*;

use asset_registry::state::asset::{Asset, ASSET_SEED};

use crate::state::appraisal_config::{AppraisalConfig, APPRAISAL_CONFIG_SEED};
use crate::state::appraisal_round::{AppraisalRound, APPRAISAL_ROUND_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct FinalizeAppraisal<'info> {
    #[account(
        mut,
        seeds = [APPRAISAL_ROUND_SEED, &asset_id],
        bump = round.bump,
    )]
    pub round: Account<'info, AppraisalRound>,

    #[account(
        mut,
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
        seeds::program = asset_registry_program.key(),
    )]
    pub asset: Account<'info, Asset>,

    #[account(
        seeds = [APPRAISAL_CONFIG_SEED],
        bump = config.bump,
    )]
    pub config: Account<'info, AppraisalConfig>,

    /// CHECK: Asset registry program for cross-program PDA validation
    pub asset_registry_program: UncheckedAccount<'info>,

    pub caller: Signer<'info>,
}
