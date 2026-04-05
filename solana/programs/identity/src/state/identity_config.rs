use anchor_lang::prelude::*;

pub const IDENTITY_CONFIG_SEED: &[u8] = b"identity_config";

#[account]
pub struct IdentityConfig {
    pub version: u8,
    pub authority: Pubkey,
    pub trusted_oracle: Pubkey,
    pub bump: u8,
}

impl IdentityConfig {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 1;
}
