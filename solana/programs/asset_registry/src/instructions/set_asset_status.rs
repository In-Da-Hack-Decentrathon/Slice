use anchor_lang::prelude::*;

use identity::state::identity_config::{IdentityConfig, IDENTITY_CONFIG_SEED};

use crate::error::AssetRegistryError;
use crate::state::asset::{Asset, ASSET_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct SetAssetStatus<'info> {
    #[account(
        mut,
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
    )]
    pub asset: Account<'info, Asset>,

    #[account(
        seeds = [IDENTITY_CONFIG_SEED],
        bump = config.bump,
        seeds::program = identity_program.key(),
        constraint = oracle.key() == config.trusted_oracle @ AssetRegistryError::NotAssetOwner,
    )]
    pub config: Account<'info, IdentityConfig>,

    /// CHECK: Identity program for cross-program PDA validation
    pub identity_program: UncheckedAccount<'info>,

    pub oracle: Signer<'info>,
}
