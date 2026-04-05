use anchor_lang::prelude::*;

pub const USER_SEED: &[u8] = b"user";

#[account]
pub struct User {
    pub version: u8,
    pub wallet: Pubkey,
    pub name_hash: [u8; 32],
    pub role: UserRole,
    pub created_at: i64,
    pub bump: u8,
}

impl User {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 1 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum UserRole {
    Regular = 0,
    Verifier = 1,
    Appraiser = 2,
    Lawyer = 3,
    Notary = 4,
    Admin = 5,
}

impl UserRole {
    pub fn requires_reputation(self) -> bool {
        matches!(self, Self::Appraiser | Self::Lawyer | Self::Notary | Self::Admin)
    }
}
