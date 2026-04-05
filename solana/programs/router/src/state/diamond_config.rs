use anchor_lang::prelude::*;

pub const DIAMOND_CONFIG_SEED: &[u8] = b"diamond_config";
pub const MAX_PLATFORM_NAME_LEN: usize = 32;
pub const MAX_PLATFORM_URL_LEN: usize = 64;

#[account]
pub struct DiamondConfig {
    pub version: u8,
    pub authority: Pubkey,
    pub trusted_oracle: Pubkey,
    // Facets (10 programs)
    pub identity_program: Pubkey,
    pub asset_registry_program: Pubkey,
    pub validation_program: Pubkey,
    pub agreement_program: Pubkey,
    pub execution_program: Pubkey,
    pub appraisal_program: Pubkey,
    pub vault_program: Pubkey,
    pub auction_program: Pubkey,
    pub compliance_program: Pubkey,
    pub market_program: Pubkey,
    // Platform metadata
    pub platform_name: [u8; MAX_PLATFORM_NAME_LEN],
    pub platform_name_len: u8,
    pub platform_url: [u8; MAX_PLATFORM_URL_LEN],
    pub platform_url_len: u8,
    // Config
    pub paused: bool,
    pub is_devnet: bool,
    pub mock_operator: Option<Pubkey>,
    pub bump: u8,
}

impl DiamondConfig {
    // 8 disc + 1 ver + (12 * 32) pubkeys + 32 name + 1 name_len + 64 url + 1 url_len
    //   + 1 paused + 1 is_devnet + 33 mock_op + 1 bump
    pub const SPACE: usize = 8 + 1 + (12 * 32) + MAX_PLATFORM_NAME_LEN + 1
        + MAX_PLATFORM_URL_LEN + 1 + 1 + 1 + 33 + 1;

    pub fn platform_name_str(&self) -> &str {
        let len = self.platform_name_len as usize;
        core::str::from_utf8(&self.platform_name[..len]).unwrap_or("")
    }

    pub fn platform_url_str(&self) -> &str {
        let len = self.platform_url_len as usize;
        core::str::from_utf8(&self.platform_url[..len]).unwrap_or("")
    }
}
