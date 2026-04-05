use anchor_lang::prelude::*;

use crate::state::legal_task::{LegalTask, LEGAL_TASK_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct CreateLegalTask<'info> {
    #[account(
        init,
        payer = authority,
        space = LegalTask::SPACE,
        seeds = [LEGAL_TASK_SEED, &asset_id],
        bump,
    )]
    pub task: Account<'info, LegalTask>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
