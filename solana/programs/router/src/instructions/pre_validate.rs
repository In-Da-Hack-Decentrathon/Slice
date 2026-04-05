use anchor_lang::prelude::*;

use identity::state::kyc_attestation::{KycAttestation, KYC_ATTESTATION_SEED};
use identity::state::kyc_provider::KycProvider;

use crate::state::diamond_config::{DiamondConfig, DIAMOND_CONFIG_SEED};

#[derive(Accounts)]
#[instruction(provider: KycProvider)]
pub struct PreValidate<'info> {
    #[account(
        seeds = [DIAMOND_CONFIG_SEED],
        bump = config.bump,
    )]
    pub config: Account<'info, DiamondConfig>,

    #[account(
        seeds = [
            KYC_ATTESTATION_SEED,
            &provider.as_seed(),
            user_wallet.key().as_ref(),
        ],
        bump = kyc_attestation.bump,
        seeds::program = config.identity_program,
    )]
    pub kyc_attestation: Account<'info, KycAttestation>,

    /// CHECK: The user wallet being validated
    pub user_wallet: UncheckedAccount<'info>,
}
