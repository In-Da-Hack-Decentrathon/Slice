use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;

pub use instructions::*;

declare_id!("7yqgQojYbMyEFH8zxbvccBXk63y6T9tuuzWHyKYsE4Y6");

#[program]
pub mod validation {
    use super::*;
    use crate::domain::validation::{
        assert_key_active, assert_owner_matches, assert_threshold_not_reached,
        verify_ed25519_signature,
    };
    use crate::error::ValidationError;
    use asset_registry::state::asset::AssetStatus;
    use identity::state::user::UserRole;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn verify_asset(
        ctx: Context<VerifyAsset>,
        asset_id: [u8; 32],
        public_key: [u8; 32],
        signature: [u8; 64],
        verifier_name_hash: [u8; 32],
    ) -> Result<()> {
        let user = &ctx.accounts.user;
        require!(user.role == UserRole::Verifier, ValidationError::NotVerifier);

        let record = &ctx.accounts.public_key_record;
        assert_key_active(record.is_active)
            .map_err(|_| error!(ValidationError::PublicKeyInactive))?;
        assert_owner_matches(
            &record.owner_address.to_bytes(),
            &ctx.accounts.verifier.key().to_bytes(),
        )
        .map_err(|_| error!(ValidationError::OwnerMismatch))?;

        verify_ed25519_signature(
            &ctx.accounts.instructions_sysvar,
            &public_key,
            &asset_id,
            &signature,
        )
        .map_err(|_| error!(ValidationError::InvalidSignature))?;

        let asset = &ctx.accounts.asset;
        assert_threshold_not_reached(asset.verification_count, asset.verification_threshold)
            .map_err(|_| error!(ValidationError::ThresholdReached))?;

        let verification = &mut ctx.accounts.asset_verification;
        verification.version = 1;
        verification.asset_id = asset_id;
        verification.index = asset.verification_count;
        verification.verifier = ctx.accounts.verifier.key();
        verification.verifier_name_hash = verifier_name_hash;
        verification.public_key_used = public_key;
        verification.signature = signature;
        verification.verified_at = Clock::get()?.unix_timestamp;
        verification.bump = ctx.bumps.asset_verification;

        let asset = &mut ctx.accounts.asset;
        let new_count = asset.verification_count
            .checked_add(1)
            .ok_or(error!(ValidationError::ThresholdReached))?;
        asset.verification_count = new_count;
        asset.updated_at = Clock::get()?.unix_timestamp;

        if new_count >= asset.verification_threshold {
            asset.status = AssetStatus::Verified;
        }

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
