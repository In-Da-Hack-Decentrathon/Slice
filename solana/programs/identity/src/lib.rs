use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;
pub use state::kyc_provider::KycProvider;
pub use state::user::UserRole;

declare_id!("CYJDSpMy39pSNgWs9YFeoqbLXuMC8LLg8mrD8DJdTPox");

#[program]
pub mod identity {
    use super::*;
    use crate::domain::validation::assert_key_active;
    use crate::error::IdentityError;
    use crate::state::kyc_provider::KycProvider;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        trusted_oracle: Pubkey,
    ) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.version = 1;
        config.authority = ctx.accounts.authority.key();
        config.trusted_oracle = trusted_oracle;
        config.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn register_user(
        ctx: Context<RegisterUser>,
        name_hash: [u8; 32],
    ) -> Result<()> {
        let user = &mut ctx.accounts.user;
        user.version = 1;
        user.wallet = ctx.accounts.wallet.key();
        user.name_hash = name_hash;
        user.role = UserRole::Regular;
        user.created_at = Clock::get()?.unix_timestamp;
        user.bump = ctx.bumps.user;
        Ok(())
    }

    pub fn grant_verifier_role(ctx: Context<GrantVerifierRole>) -> Result<()> {
        ctx.accounts.user.role = UserRole::Verifier;
        Ok(())
    }

    pub fn grant_role(ctx: Context<GrantRole>, role: UserRole) -> Result<()> {
        require!(role != UserRole::Regular, IdentityError::InvalidRole);

        let now = Clock::get()?.unix_timestamp;

        ctx.accounts.user.role = role;

        let rep = &mut ctx.accounts.reputation;
        rep.version = 1;
        rep.wallet = ctx.accounts.user.wallet;
        rep.role = role;
        rep.rating_score = 0;
        rep.successful_deals = 0;
        rep.failed_deals = 0;
        rep.total_votes_cast = 0;
        rep.stake_lamports = 0;
        rep.created_at = now;
        rep.updated_at = now;
        rep.bump = ctx.bumps.reputation;
        Ok(())
    }

    pub fn update_reputation(
        ctx: Context<UpdateReputation>,
        delta_score: i32,
        success: bool,
    ) -> Result<()> {
        let rep = &mut ctx.accounts.reputation;
        rep.rating_score = rep.rating_score.saturating_add(delta_score);
        if success {
            rep.successful_deals = rep.successful_deals.saturating_add(1);
        } else {
            rep.failed_deals = rep.failed_deals.saturating_add(1);
        }
        rep.updated_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    pub fn revoke_role(ctx: Context<RevokeRole>) -> Result<()> {
        crate::domain::validation::assert_not_regular(ctx.accounts.user.role)
            .map_err(|_| error!(IdentityError::AlreadyRegular))?;
        ctx.accounts.user.role = UserRole::Regular;
        Ok(())
    }

    pub fn update_role(ctx: Context<UpdateRole>, new_role: UserRole) -> Result<()> {
        crate::domain::validation::assert_role_change_valid(ctx.accounts.user.role, new_role)
            .map_err(Into::<Error>::into)?;
        ctx.accounts.user.role = new_role;
        let rep = &mut ctx.accounts.reputation;
        let now = Clock::get()?.unix_timestamp;
        if !new_role.requires_reputation() && rep.version > 0 {
            return rep.close(ctx.accounts.oracle.to_account_info());
        }
        if rep.version == 0 {
            rep.initialize(ctx.accounts.user.wallet, new_role, now, ctx.bumps.reputation);
        } else {
            rep.role = new_role;
            rep.updated_at = now;
        }
        Ok(())
    }

    pub fn add_public_key(
        ctx: Context<AddPublicKey>,
        public_key: [u8; 32],
        owner_name_hash: [u8; 32],
    ) -> Result<()> {
        let record = &mut ctx.accounts.public_key_record;
        record.version = 1;
        record.public_key = public_key;
        record.owner_address = ctx.accounts.owner.key();
        record.owner_name_hash = owner_name_hash;
        record.is_active = true;
        record.right_granted_by = ctx.accounts.owner.key();
        record.created_at = Clock::get()?.unix_timestamp;
        record.bump = ctx.bumps.public_key_record;
        Ok(())
    }

    pub fn revoke_public_key(
        ctx: Context<RevokePublicKey>,
        _public_key: [u8; 32],
    ) -> Result<()> {
        let record = &ctx.accounts.public_key_record;
        let authority = ctx.accounts.authority.key();
        require!(
            authority == record.owner_address,
            IdentityError::UnauthorizedOracleAction
        );
        assert_key_active(record.is_active).map_err(|_| error!(IdentityError::PublicKeyRevoked))?;
        ctx.accounts.public_key_record.is_active = false;
        Ok(())
    }

    pub fn create_kyc_attestation(
        ctx: Context<CreateKycAttestation>,
        provider: KycProvider,
        status_hash: [u8; 32],
        expires_at: i64,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(expires_at > now, IdentityError::KycExpired);

        let attestation = &mut ctx.accounts.kyc_attestation;
        attestation.version = 1;
        attestation.wallet = ctx.accounts.wallet.key();
        attestation.provider = provider;
        attestation.status_hash = status_hash;
        attestation.verified_at = Clock::get()?.unix_timestamp;
        attestation.expires_at = expires_at;
        attestation.is_valid = true;
        attestation.bump = ctx.bumps.kyc_attestation;
        Ok(())
    }

    pub fn revoke_kyc_attestation(
        ctx: Context<RevokeKycAttestation>,
        _provider: KycProvider,
    ) -> Result<()> {
        ctx.accounts.kyc_attestation.is_valid = false;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
