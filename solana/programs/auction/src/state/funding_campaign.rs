use anchor_lang::prelude::*;

pub const CAMPAIGN_SEED: &[u8] = b"campaign";

#[account]
pub struct FundingCampaign {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub vault: Pubkey,
    pub fraction_mint: Pubkey,
    pub total_tokens: u64,
    pub price_per_token: u64,
    pub min_holders: u8,
    pub payment_mint: Pubkey,
    pub total_raised: u64,
    pub investor_count: u16,
    pub start_time: i64,
    pub end_time: i64,
    pub status: CampaignStatus,
    pub settled_at: i64,
    pub bump: u8,
}

impl FundingCampaign {
    pub const SPACE: usize = 8 + 1 + 32 + 32 + 32 + 8 + 8 + 1 + 32 + 8 + 2 + 8 + 8 + 1 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum CampaignStatus {
    Open = 0,
    Funded = 1,
    Failed = 2,
    Settled = 3,
    Cancelled = 4,
}
