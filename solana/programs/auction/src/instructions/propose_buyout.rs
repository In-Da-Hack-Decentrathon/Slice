use anchor_lang::prelude::*;

use vault::state::vault_account::{Vault, VAULT_SEED};

use crate::state::buyout_auction::{BuyoutAuction, BUYOUT_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], buyout_id: [u8; 32])]
pub struct ProposeBuyout<'info> {
    #[account(
        init,
        payer = proposer,
        space = BuyoutAuction::SPACE,
        seeds = [BUYOUT_SEED, &asset_id, &buyout_id],
        bump,
    )]
    pub buyout: Account<'info, BuyoutAuction>,

    #[account(
        seeds = [VAULT_SEED, &asset_id],
        bump = vault.bump,
        seeds::program = vault_program.key(),
    )]
    pub vault: Account<'info, Vault>,

    /// CHECK: Vault program for cross-program PDA validation
    pub vault_program: UncheckedAccount<'info>,

    #[account(mut)]
    pub proposer: Signer<'info>,

    pub system_program: Program<'info, System>,
}
