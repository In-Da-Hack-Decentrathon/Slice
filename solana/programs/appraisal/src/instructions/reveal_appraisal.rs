use anchor_lang::prelude::*;

use crate::state::appraisal_commit::{AppraisalCommit, APPRAISAL_COMMIT_SEED};
use crate::state::appraisal_round::{AppraisalRound, APPRAISAL_ROUND_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct RevealAppraisal<'info> {
    #[account(
        mut,
        seeds = [APPRAISAL_COMMIT_SEED, &asset_id, appraiser.key().as_ref()],
        bump = commit.bump,
    )]
    pub commit: Account<'info, AppraisalCommit>,

    #[account(
        mut,
        seeds = [APPRAISAL_ROUND_SEED, &asset_id],
        bump = round.bump,
    )]
    pub round: Account<'info, AppraisalRound>,

    pub appraiser: Signer<'info>,
}
