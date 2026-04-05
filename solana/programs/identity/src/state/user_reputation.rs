use anchor_lang::prelude::*;

use crate::state::user::UserRole;

pub const REPUTATION_SEED: &[u8] = b"reputation";

#[account]
pub struct UserReputation {
    pub version: u8,
    pub wallet: Pubkey,
    pub role: UserRole,
    pub rating_score: i32,
    pub successful_deals: u32,
    pub failed_deals: u32,
    pub total_votes_cast: u32,
    pub stake_lamports: u64,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,
}

impl UserReputation {
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 4 + 4 + 4 + 4 + 8 + 8 + 8 + 1;

    pub fn initialize(&mut self, wallet: Pubkey, role: UserRole, now: i64, bump: u8) {
        self.version = 1;
        self.wallet = wallet;
        self.role = role;
        self.created_at = now;
        self.updated_at = now;
        self.bump = bump;
    }
}
