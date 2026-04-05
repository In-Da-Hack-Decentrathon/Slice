use anchor_lang::prelude::*;

use crate::error::AssetRegistryError;
use crate::state::asset::{Asset, AssetStatus, ASSET_SEED};
use crate::state::asset_attribute::{AssetAttribute, ASSET_ATTRIBUTE_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], key_hash: [u8; 32])]
pub struct RemoveAssetAttribute<'info> {
    #[account(
        mut,
        close = owner,
        seeds = [ASSET_ATTRIBUTE_SEED, &asset_id, &key_hash],
        bump = attribute.bump,
    )]
    pub attribute: Account<'info, AssetAttribute>,

    #[account(
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
        constraint = asset.current_owner == owner.key() @ AssetRegistryError::NotAssetOwner,
        constraint = asset.status == AssetStatus::PendingVerification @ AssetRegistryError::AssetLocked,
    )]
    pub asset: Account<'info, Asset>,

    #[account(mut)]
    pub owner: Signer<'info>,
}
