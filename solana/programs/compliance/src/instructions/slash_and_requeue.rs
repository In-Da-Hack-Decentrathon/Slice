use anchor_lang::prelude::*;

use crate::state::legal_task::{LegalTask, LEGAL_TASK_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct SlashAndRequeue<'info> {
    #[account(
        mut,
        seeds = [LEGAL_TASK_SEED, &asset_id],
        bump = task.bump,
    )]
    pub task: Account<'info, LegalTask>,

    pub caller: Signer<'info>,
}
