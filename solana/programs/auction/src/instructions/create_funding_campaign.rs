use anchor_lang::prelude::*;

use vault::state::vault_account::{Vault, VAULT_SEED};

use crate::state::funding_campaign::{FundingCampaign, CAMPAIGN_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct CreateFundingCampaign<'info> {
    #[account(
        init,
        payer = seller,
        space = FundingCampaign::SPACE,
        seeds = [CAMPAIGN_SEED, &asset_id],
        bump,
    )]
    pub campaign: Account<'info, FundingCampaign>,

    #[account(
        seeds = [VAULT_SEED, &asset_id],
        bump = vault.bump,
        seeds::program = vault_program.key(),
    )]
    pub vault: Account<'info, Vault>,

    /// CHECK: Vault program for cross-program PDA validation
    pub vault_program: UncheckedAccount<'info>,

    #[account(mut)]
    pub seller: Signer<'info>,

    pub system_program: Program<'info, System>,
}
