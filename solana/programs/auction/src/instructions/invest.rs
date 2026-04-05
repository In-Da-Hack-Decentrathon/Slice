use anchor_lang::prelude::*;

use crate::state::funding_campaign::{FundingCampaign, CAMPAIGN_SEED};
use crate::state::investor_deposit::{InvestorDeposit, DEPOSIT_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct Invest<'info> {
    #[account(
        init,
        payer = investor,
        space = InvestorDeposit::SPACE,
        seeds = [DEPOSIT_SEED, &asset_id, investor.key().as_ref()],
        bump,
    )]
    pub deposit: Account<'info, InvestorDeposit>,

    #[account(
        mut,
        seeds = [CAMPAIGN_SEED, &asset_id],
        bump = campaign.bump,
    )]
    pub campaign: Account<'info, FundingCampaign>,

    #[account(mut)]
    pub investor: Signer<'info>,

    pub system_program: Program<'info, System>,
}
