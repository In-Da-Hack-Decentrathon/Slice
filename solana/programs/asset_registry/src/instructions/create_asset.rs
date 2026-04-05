use anchor_lang::prelude::*;

use crate::state::asset::{Asset, ASSET_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct CreateAsset<'info> {
    #[account(
        init,
        payer = owner,
        space = Asset::SPACE,
        seeds = [ASSET_SEED, &asset_id],
        bump,
    )]
    pub asset: Account<'info, Asset>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
}
