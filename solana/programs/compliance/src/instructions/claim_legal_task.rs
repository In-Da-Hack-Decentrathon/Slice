use anchor_lang::prelude::*;

use identity::state::user::{User, USER_SEED};

use crate::state::legal_task::{LegalTask, LEGAL_TASK_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct ClaimLegalTask<'info> {
    #[account(
        mut,
        seeds = [LEGAL_TASK_SEED, &asset_id],
        bump = task.bump,
    )]
    pub task: Account<'info, LegalTask>,

    #[account(
        seeds = [USER_SEED, lawyer.key().as_ref()],
        bump = user.bump,
        seeds::program = identity_program.key(),
    )]
    pub user: Account<'info, User>,

    /// CHECK: Identity program for cross-program PDA validation
    pub identity_program: UncheckedAccount<'info>,

    pub lawyer: Signer<'info>,
}
