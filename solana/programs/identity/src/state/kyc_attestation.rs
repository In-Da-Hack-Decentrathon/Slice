use anchor_lang::prelude::*;

use super::kyc_provider::KycProvider;

pub const KYC_ATTESTATION_SEED: &[u8] = b"kyc";

#[account]
pub struct KycAttestation {
    pub version: u8,
    pub wallet: Pubkey,
    pub provider: KycProvider,
    pub status_hash: [u8; 32],
    pub verified_at: i64,
    pub expires_at: i64,
    pub is_valid: bool,
    pub bump: u8,
}

impl KycAttestation {
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 32 + 8 + 8 + 1 + 1;
}
