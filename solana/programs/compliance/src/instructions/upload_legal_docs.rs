use anchor_lang::prelude::*;

use asset_registry::state::asset::{Asset, ASSET_SEED};

use crate::state::legal_task::{LegalTask, LEGAL_TASK_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct UploadLegalDocs<'info> {
    #[account(
        mut,
        seeds = [LEGAL_TASK_SEED, &asset_id],
        bump = task.bump,
    )]
    pub task: Account<'info, LegalTask>,

    #[account(
        mut,
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
        seeds::program = asset_registry_program.key(),
    )]
    pub asset: Account<'info, Asset>,

    /// CHECK: Asset registry program for cross-program PDA validation
    pub asset_registry_program: UncheckedAccount<'info>,

    pub lawyer: Signer<'info>,
}
