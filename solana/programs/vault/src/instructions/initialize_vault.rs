use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use asset_registry::state::asset::{Asset, ASSET_SEED};

use crate::error::VaultError;
use crate::state::vault_account::{Vault, FRACTION_MINT_SEED, VAULT_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], total_supply: u64)]
pub struct InitializeVault<'info> {
    #[account(
        init,
        payer = owner,
        space = Vault::SPACE,
        seeds = [VAULT_SEED, &asset_id],
        bump,
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        init,
        payer = owner,
        seeds = [FRACTION_MINT_SEED, &asset_id],
        bump,
        mint::decimals = 0,
        mint::authority = vault,
        mint::freeze_authority = vault,
        mint::token_program = token_program,
    )]
    pub fraction_mint: InterfaceAccount<'info, Mint>,

    #[account(
        init,
        payer = owner,
        associated_token::mint = fraction_mint,
        associated_token::authority = vault,
        associated_token::token_program = token_program,
    )]
    pub vault_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
        seeds::program = asset_registry_program.key(),
        constraint = asset.current_owner == owner.key() @ VaultError::NotAssetOwner,
    )]
    pub asset: Account<'info, Asset>,

    /// CHECK: Asset registry program for cross-program PDA validation
    pub asset_registry_program: UncheckedAccount<'info>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}
