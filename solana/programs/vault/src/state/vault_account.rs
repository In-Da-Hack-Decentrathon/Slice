use anchor_lang::prelude::*;

pub const VAULT_SEED: &[u8] = b"vault";
pub const FRACTION_MINT_SEED: &[u8] = b"fraction_mint";

#[account]
pub struct Vault {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub owner: Pubkey,
    pub fraction_mint: Pubkey,
    pub total_supply: u64,
    pub token_price_lamports: u64,
    pub status: VaultStatus,
    pub created_at: i64,
    pub bump: u8,
    pub mint_bump: u8,
}

impl Vault {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 32 + 8 + 8 + 1 + 8 + 1 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum VaultStatus {
    Active = 0,
    BuyoutProposed = 1,
    Dissolved = 2,
}
