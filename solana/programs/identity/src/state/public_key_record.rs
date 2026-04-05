use anchor_lang::prelude::*;

pub const PUBKEY_RECORD_SEED: &[u8] = b"pubkey";

#[account]
pub struct PublicKeyRecord {
    pub version: u8,
    pub public_key: [u8; 32],
    pub owner_address: Pubkey,
    pub owner_name_hash: [u8; 32],
    pub is_active: bool,
    pub right_granted_by: Pubkey,
    pub created_at: i64,
    pub bump: u8,
}

impl PublicKeyRecord {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 32 + 1 + 32 + 8 + 1;
}
