use anchor_lang::prelude::*;

use asset_registry::state::asset::{Asset, ASSET_SEED};

use crate::state::notary_round::{NotaryRound, NotaryRoundType, NOTARY_ROUND_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], round_type: NotaryRoundType)]
pub struct FinalizeNotaryRound<'info> {
    #[account(
        mut,
        seeds = [NOTARY_ROUND_SEED, &asset_id, &[round_type as u8]],
        bump = round.bump,
    )]
    pub round: Account<'info, NotaryRound>,

    #[account(
        mut,
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
        seeds::program = asset_registry_program.key(),
    )]
    pub asset: Account<'info, Asset>,

    /// CHECK: Asset registry program for cross-program PDA validation
    pub asset_registry_program: UncheckedAccount<'info>,

    pub caller: Signer<'info>,
}
