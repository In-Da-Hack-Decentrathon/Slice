use anchor_lang::prelude::*;

use crate::state::funding_campaign::{FundingCampaign, CAMPAIGN_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct CloseFunding<'info> {
    #[account(
        mut,
        seeds = [CAMPAIGN_SEED, &asset_id],
        bump = campaign.bump,
    )]
    pub campaign: Account<'info, FundingCampaign>,

    pub caller: Signer<'info>,
}
