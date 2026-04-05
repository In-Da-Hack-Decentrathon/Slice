use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;
pub use identity::state::kyc_provider::KycProvider;

declare_id!("EncUKRwbJNy2f9qfMi4xt6SLYppd3GvFNoiEuDpXCUQf");

#[program]
pub mod router {
    use super::*;
    use crate::domain::validation::{assert_kyc_valid, is_mock_operator_allowed};
    use crate::error::RouterError;
    use identity::state::kyc_provider::KycProvider;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn initialize_diamond(
        ctx: Context<InitializeDiamond>,
        trusted_oracle: Pubkey,
        identity_program: Pubkey,
        asset_registry_program: Pubkey,
        validation_program: Pubkey,
        agreement_program: Pubkey,
        execution_program: Pubkey,
        appraisal_program: Pubkey,
        vault_program: Pubkey,
        auction_program: Pubkey,
        compliance_program: Pubkey,
        market_program: Pubkey,
        platform_name: String,
        platform_url: String,
        is_devnet: bool,
        mock_operator: Option<Pubkey>,
    ) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.version = 2;
        config.authority = ctx.accounts.authority.key();
        config.trusted_oracle = trusted_oracle;
        config.identity_program = identity_program;
        config.asset_registry_program = asset_registry_program;
        config.validation_program = validation_program;
        config.agreement_program = agreement_program;
        config.execution_program = execution_program;
        config.appraisal_program = appraisal_program;
        config.vault_program = vault_program;
        config.auction_program = auction_program;
        config.compliance_program = compliance_program;
        config.market_program = market_program;

        let name_bytes = platform_name.as_bytes();
        let name_len = name_bytes.len().min(crate::state::diamond_config::MAX_PLATFORM_NAME_LEN);
        config.platform_name[..name_len].copy_from_slice(&name_bytes[..name_len]);
        config.platform_name_len = name_len as u8;

        let url_bytes = platform_url.as_bytes();
        let url_len = url_bytes.len().min(crate::state::diamond_config::MAX_PLATFORM_URL_LEN);
        config.platform_url[..url_len].copy_from_slice(&url_bytes[..url_len]);
        config.platform_url_len = url_len as u8;

        config.paused = false;
        config.is_devnet = is_devnet;
        config.mock_operator = mock_operator;
        config.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn update_facet(
        ctx: Context<UpdateFacet>,
        facet_index: u8,
        new_program_id: Pubkey,
    ) -> Result<()> {
        require!(new_program_id != Pubkey::default(), RouterError::InvalidFacetAddress);

        let config = &mut ctx.accounts.config;
        match facet_index {
            0 => config.identity_program = new_program_id,
            1 => config.asset_registry_program = new_program_id,
            2 => config.validation_program = new_program_id,
            3 => config.agreement_program = new_program_id,
            4 => config.execution_program = new_program_id,
            5 => config.appraisal_program = new_program_id,
            6 => config.vault_program = new_program_id,
            7 => config.auction_program = new_program_id,
            8 => config.compliance_program = new_program_id,
            9 => config.market_program = new_program_id,
            _ => return Err(error!(RouterError::InvalidFacetAddress)),
        }
        Ok(())
    }

    pub fn set_paused(ctx: Context<SetPaused>, paused: bool) -> Result<()> {
        ctx.accounts.config.paused = paused;
        Ok(())
    }

    pub fn pre_validate(ctx: Context<PreValidate>, provider: KycProvider) -> Result<()> {
        let config = &ctx.accounts.config;
        require!(!config.paused, RouterError::PlatformPaused);

        if provider.is_mock() {
            require!(config.is_devnet, RouterError::KycProviderNotTrusted);
        }

        let signer_bytes = ctx.accounts.user_wallet.key().to_bytes();
        let mock_op = config.mock_operator.map(|p| p.to_bytes());
        let mock_op_ref = mock_op.as_ref();

        if is_mock_operator_allowed(config.is_devnet, &signer_bytes, mock_op_ref) {
            return Ok(());
        }

        let kyc = &ctx.accounts.kyc_attestation;
        let now = Clock::get()?.unix_timestamp;
        assert_kyc_valid(kyc.is_valid, kyc.expires_at, now)
            .map_err(|_| error!(RouterError::KycRequired))?;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
