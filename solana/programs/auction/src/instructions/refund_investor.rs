use anchor_lang::prelude::*;

use crate::state::funding_campaign::{FundingCampaign, CAMPAIGN_SEED};
use crate::state::investor_deposit::{InvestorDeposit, DEPOSIT_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct RefundInvestor<'info> {
    #[account(
        mut,
        seeds = [DEPOSIT_SEED, &asset_id, deposit.investor.as_ref()],
        bump = deposit.bump,
    )]
    pub deposit: Account<'info, InvestorDeposit>,

    #[account(
        seeds = [CAMPAIGN_SEED, &asset_id],
        bump = campaign.bump,
    )]
    pub campaign: Account<'info, FundingCampaign>,

    /// CHECK: Investor wallet to receive refund
    #[account(mut)]
    pub investor: UncheckedAccount<'info>,

    pub caller: Signer<'info>,
}
