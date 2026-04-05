use anchor_lang::prelude::*;

use crate::error::IdentityError;
use crate::state::identity_config::{IdentityConfig, IDENTITY_CONFIG_SEED};
use crate::state::kyc_attestation::{KycAttestation, KYC_ATTESTATION_SEED};
use crate::state::kyc_provider::KycProvider;

#[derive(Accounts)]
#[instruction(provider: KycProvider)]
pub struct CreateKycAttestation<'info> {
    #[account(
        init,
        payer = oracle,
        space = KycAttestation::SPACE,
        seeds = [
            KYC_ATTESTATION_SEED,
            &provider.as_seed(),
            wallet.key().as_ref(),
        ],
        bump,
    )]
    pub kyc_attestation: Account<'info, KycAttestation>,

    /// CHECK: The wallet this attestation is for
    pub wallet: UncheckedAccount<'info>,

    #[account(
        seeds = [IDENTITY_CONFIG_SEED],
        bump = config.bump,
        constraint = oracle.key() == config.trusted_oracle @ IdentityError::UnauthorizedOracleAction,
    )]
    pub config: Account<'info, IdentityConfig>,

    #[account(mut)]
    pub oracle: Signer<'info>,

    pub system_program: Program<'info, System>,
}
