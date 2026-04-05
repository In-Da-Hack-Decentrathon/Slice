use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;
pub use state::asset::AssetStatus;
pub use state::asset_attribute::AttributeType;

declare_id!("6f5MvzPmBw9n9dTvX6UWMVHAYPwtPjbjUwKytKRdo1jR");

#[program]
pub mod asset_registry {
    use super::*;
    use crate::domain::validation::{
        copy_description_to_buffer, validate_description_length, validate_threshold,
    };
    use crate::error::AssetRegistryError;
    use crate::state::asset_attribute::{MAX_ATTRIBUTE_KEY_LEN, MAX_ATTRIBUTE_VALUE_LEN};

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn create_asset(
        ctx: Context<CreateAsset>,
        asset_id: [u8; 32],
        description: String,
        verification_threshold: u8,
    ) -> Result<()> {
        require!(
            validate_description_length(&description).is_ok(),
            AssetRegistryError::DescriptionTooLong
        );
        require!(
            validate_threshold(verification_threshold).is_ok(),
            AssetRegistryError::InvalidThreshold
        );

        let (desc_buffer, desc_len) = copy_description_to_buffer(&description);
        let now = Clock::get()?.unix_timestamp;

        let asset = &mut ctx.accounts.asset;
        asset.version = 2;
        asset.asset_id = asset_id;
        asset.description = desc_buffer;
        asset.description_len = desc_len;
        asset.current_owner = ctx.accounts.owner.key();
        asset.status = AssetStatus::PendingVerification;
        asset.verification_count = 0;
        asset.verification_threshold = verification_threshold;
        asset.original_owner = ctx.accounts.owner.key();
        asset.created_at = now;
        asset.updated_at = now;
        asset.bump = ctx.bumps.asset;

        // V2 defaults
        asset.evaluation_count = 0;
        asset.evaluation_threshold = 0;
        asset.minimum_price = 0;
        asset.vault = None;
        asset.fraction_mint = None;
        asset.total_supply = 0;
        asset.min_fraction_holders = 0;
        asset.funding_target = 0;
        asset.lawyer = None;
        asset.legal_deadline = 0;
        asset.spv_document_hash = None;
        Ok(())
    }

    pub fn add_asset_attribute(
        ctx: Context<AddAssetAttribute>,
        asset_id: [u8; 32],
        _key_hash: [u8; 32],
        key: String,
        value: String,
        value_type: AttributeType,
    ) -> Result<()> {
        require!(key.len() <= MAX_ATTRIBUTE_KEY_LEN, AssetRegistryError::AttributeKeyTooLong);
        require!(value.len() <= MAX_ATTRIBUTE_VALUE_LEN, AssetRegistryError::AttributeValueTooLong);

        let attr = &mut ctx.accounts.attribute;
        attr.version = 1;
        attr.asset_id = asset_id;

        let key_bytes = key.as_bytes();
        let key_len = key_bytes.len().min(MAX_ATTRIBUTE_KEY_LEN);
        attr.key[..key_len].copy_from_slice(&key_bytes[..key_len]);
        attr.key_len = key_len as u8;

        let val_bytes = value.as_bytes();
        let val_len = val_bytes.len().min(MAX_ATTRIBUTE_VALUE_LEN);
        attr.value[..val_len].copy_from_slice(&val_bytes[..val_len]);
        attr.value_len = val_len as u8;

        attr.value_type = value_type;
        attr.created_at = Clock::get()?.unix_timestamp;
        attr.bump = ctx.bumps.attribute;
        Ok(())
    }

    pub fn remove_asset_attribute(
        _ctx: Context<RemoveAssetAttribute>,
        _asset_id: [u8; 32],
        _key_hash: [u8; 32],
    ) -> Result<()> {
        Ok(())
    }

    pub fn set_asset_status(
        ctx: Context<SetAssetStatus>,
        _asset_id: [u8; 32],
        new_status: AssetStatus,
    ) -> Result<()> {
        let asset = &ctx.accounts.asset;
        let valid = matches!(
            (asset.status, new_status),
            (AssetStatus::PendingVerification, AssetStatus::NotaryPreCheck)
                | (AssetStatus::PendingVerification, AssetStatus::Cancelled)
                | (AssetStatus::NotaryPreCheck, AssetStatus::Verified)
                | (AssetStatus::NotaryPreCheck, AssetStatus::Cancelled)
                | (AssetStatus::Verified, AssetStatus::PendingEvaluation)
                | (AssetStatus::Verified, AssetStatus::Cancelled)
                | (AssetStatus::PendingEvaluation, AssetStatus::Evaluated)
                | (AssetStatus::PendingEvaluation, AssetStatus::Cancelled)
                | (AssetStatus::Evaluated, AssetStatus::Funding)
                | (AssetStatus::Evaluated, AssetStatus::Cancelled)
                | (AssetStatus::Funding, AssetStatus::InLegalPool)
                | (AssetStatus::Funding, AssetStatus::Cancelled)
                | (AssetStatus::InLegalPool, AssetStatus::LegalProcessing)
                | (AssetStatus::InLegalPool, AssetStatus::Cancelled)
                | (AssetStatus::LegalProcessing, AssetStatus::LegallyBound)
                | (AssetStatus::LegalProcessing, AssetStatus::InLegalPool)
                | (AssetStatus::LegalProcessing, AssetStatus::Cancelled)
                | (AssetStatus::LegallyBound, AssetStatus::NotaryPostCheck)
                | (AssetStatus::NotaryPostCheck, AssetStatus::Fractionalized)
                | (AssetStatus::Fractionalized, AssetStatus::Dissolved)
        );
        require!(valid, AssetRegistryError::InvalidStatusTransition);

        let asset = &mut ctx.accounts.asset;
        asset.status = new_status;
        asset.updated_at = Clock::get()?.unix_timestamp;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
