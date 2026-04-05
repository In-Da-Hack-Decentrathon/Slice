use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::state::vault_account::{Vault, FRACTION_MINT_SEED, VAULT_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32])]
pub struct DissolveVault<'info> {
    #[account(
        mut,
        seeds = [VAULT_SEED, &asset_id],
        bump = vault.bump,
        constraint = authority.key() == vault.owner @ crate::error::VaultError::NotAssetOwner,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        seeds = [FRACTION_MINT_SEED, &asset_id],
        bump = vault.mint_bump,
    )]
    pub fraction_mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        associated_token::mint = fraction_mint,
        associated_token::authority = vault,
        associated_token::token_program = token_program,
    )]
    pub vault_token_account: InterfaceAccount<'info, TokenAccount>,

    pub authority: Signer<'info>,

    pub token_program: Interface<'info, TokenInterface>,
}
