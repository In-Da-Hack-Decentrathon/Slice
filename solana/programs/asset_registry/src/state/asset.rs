use anchor_lang::prelude::*;

pub const MAX_DESCRIPTION_LEN: usize = 128;
pub const MAX_VERIFICATION_THRESHOLD: u8 = 10;
pub const MIN_VERIFICATION_THRESHOLD: u8 = 1;

pub const ASSET_SEED: &[u8] = b"asset";

#[account]
pub struct Asset {
    // V1 fields
    pub version: u8,
    pub asset_id: [u8; 32],
    pub description: [u8; MAX_DESCRIPTION_LEN],
    pub description_len: u8,
    pub current_owner: Pubkey,
    pub status: AssetStatus,
    pub verification_count: u8,
    pub verification_threshold: u8,
    pub original_owner: Pubkey,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,

    // V2 fields — evaluation & fractionalization
    pub evaluation_count: u8,
    pub evaluation_threshold: u8,
    pub minimum_price: u64,
    pub vault: Option<Pubkey>,
    pub fraction_mint: Option<Pubkey>,
    pub total_supply: u64,
    pub min_fraction_holders: u8,
    pub funding_target: u64,
    pub lawyer: Option<Pubkey>,
    pub legal_deadline: i64,
    pub spv_document_hash: Option<[u8; 32]>,
}

impl Asset {
    // V1: 8 + 1 + 32 + 128 + 1 + 32 + 1 + 1 + 1 + 32 + 8 + 8 + 1 = 254
    // V2 extra: 1 + 1 + 8 + 33 + 33 + 8 + 1 + 8 + 33 + 8 + 33 = 167
    // Total: 254 + 167 = 421
    pub const SPACE: usize = 8 + 1 + 32 + MAX_DESCRIPTION_LEN + 1 + 32 + 1 + 1 + 1 + 32 + 8 + 8 + 1
        + 1 + 1 + 8 + 33 + 33 + 8 + 1 + 8 + 33 + 8 + 33;

    pub fn description_as_str(&self) -> &str {
        let len = self.description_len as usize;
        std::str::from_utf8(&self.description[..len]).unwrap_or("")
    }

    pub fn is_verified(&self) -> bool {
        self.status == AssetStatus::Verified
    }

    pub fn is_locked(&self) -> bool {
        self.status == AssetStatus::LockedInContract
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum AssetStatus {
    PendingVerification = 0,
    NotaryPreCheck = 1,
    Verified = 2,
    PendingEvaluation = 3,
    Evaluated = 4,
    Funding = 5,
    InLegalPool = 6,
    LegalProcessing = 7,
    LegallyBound = 8,
    NotaryPostCheck = 9,
    Fractionalized = 10,
    Dissolved = 11,
    Cancelled = 12,
    LockedInContract = 13,
}
