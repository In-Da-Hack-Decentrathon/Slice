use anchor_lang::prelude::*;

pub const NOTARY_VOTE_SEED: &[u8] = b"notary_vote";

#[account]
pub struct NotaryVote {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub round_type: super::notary_round::NotaryRoundType,
    pub notary: Pubkey,
    pub is_valid: bool,
    pub vote_weight: u64,
    pub voted_at: i64,
    pub document_hash: Option<[u8; 32]>,
    pub bump: u8,
}

impl NotaryVote {
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 32 + 1 + 8 + 8 + 33 + 1;
}
