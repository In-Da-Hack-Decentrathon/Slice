use anchor_lang::prelude::*;

pub const ASSET_VERIFICATION_SEED: &[u8] = b"asset_ver";

#[account]
pub struct AssetVerification {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub index: u8,
    pub verifier: Pubkey,
    pub verifier_name_hash: [u8; 32],
    pub public_key_used: [u8; 32],
    pub signature: [u8; 64],
    pub verified_at: i64,
    pub bump: u8,
}

impl AssetVerification {
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 32 + 32 + 32 + 64 + 8 + 1;
}
