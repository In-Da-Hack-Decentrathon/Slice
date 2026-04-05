use anchor_lang::prelude::*;

use identity::state::user::{User, USER_SEED};

use crate::state::appraisal_commit::{AppraisalCommit, APPRAISAL_COMMIT_SEED};
use crate::state::appraisal_config::{AppraisalConfig, APPRAISAL_CONFIG_SEED};
use crate::state::appraisal_round::{AppraisalRound, APPRAISAL_ROUND_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct CommitAppraisal<'info> {
    #[account(
        init,
        payer = appraiser,
        space = AppraisalCommit::SPACE,
        seeds = [APPRAISAL_COMMIT_SEED, &asset_id, appraiser.key().as_ref()],
        bump,
    )]
    pub commit: Account<'info, AppraisalCommit>,

    #[account(
        mut,
        seeds = [APPRAISAL_ROUND_SEED, &asset_id],
        bump = round.bump,
    )]
    pub round: Account<'info, AppraisalRound>,

    #[account(
        seeds = [APPRAISAL_CONFIG_SEED],
        bump = config.bump,
    )]
    pub config: Account<'info, AppraisalConfig>,

    #[account(
        seeds = [USER_SEED, appraiser.key().as_ref()],
        bump = user.bump,
        seeds::program = identity_program.key(),
    )]
    pub user: Account<'info, User>,

    /// CHECK: Identity program for cross-program PDA validation
    pub identity_program: UncheckedAccount<'info>,

    #[account(mut)]
    pub appraiser: Signer<'info>,

    pub system_program: Program<'info, System>,
}
