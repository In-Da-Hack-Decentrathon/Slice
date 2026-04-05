use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;

declare_id!("8w9roRkdTZiTQNcvsgSdfpnvKeUJjQXkusABNw7rriQL");

#[program]
pub mod vault {
    use super::*;
    use crate::domain::validation::calculate_token_price;
    use crate::error::VaultError;
    use crate::state::vault_account::{VaultStatus, VAULT_SEED};
    use anchor_spl::token_interface;
    use asset_registry::state::asset::AssetStatus;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn initialize_vault(
        ctx: Context<InitializeVault>,
        asset_id: [u8; 32],
        total_supply: u64,
    ) -> Result<()> {
        require!(total_supply > 0, VaultError::InvalidTotalSupply);
        require!(
            ctx.accounts.asset.status == AssetStatus::Evaluated,
            VaultError::AssetNotEvaluated
        );

        let minimum_price = ctx.accounts.asset.minimum_price;
        let token_price = calculate_token_price(minimum_price, total_supply);
        let now = Clock::get()?.unix_timestamp;

        let v = &mut ctx.accounts.vault;
        v.version = 1;
        v.asset_id = asset_id;
        v.owner = ctx.accounts.owner.key();
        v.fraction_mint = ctx.accounts.fraction_mint.key();
        v.total_supply = total_supply;
        v.token_price_lamports = token_price;
        v.status = VaultStatus::Active;
        v.created_at = now;
        v.bump = ctx.bumps.vault;
        v.mint_bump = ctx.bumps.fraction_mint;

        // Mint total_supply tokens to vault's ATA
        let signer_seeds: &[&[&[u8]]] = &[&[VAULT_SEED, &asset_id, &[v.bump]]];

        token_interface::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                token_interface::MintTo {
                    mint: ctx.accounts.fraction_mint.to_account_info(),
                    to: ctx.accounts.vault_token_account.to_account_info(),
                    authority: ctx.accounts.vault.to_account_info(),
                },
                signer_seeds,
            ),
            total_supply,
        )?;

        // Update asset status
        let asset = &mut ctx.accounts.asset;
        asset.vault = Some(ctx.accounts.vault.key());
        asset.fraction_mint = Some(ctx.accounts.fraction_mint.key());
        asset.total_supply = total_supply;
        asset.status = AssetStatus::Funding;
        asset.updated_at = now;

        Ok(())
    }

    pub fn dissolve_vault(
        ctx: Context<DissolveVault>,
        asset_id: [u8; 32],
    ) -> Result<()> {
        let v = &ctx.accounts.vault;
        require!(
            v.status == VaultStatus::Active || v.status == VaultStatus::BuyoutProposed,
            VaultError::VaultNotActive
        );

        let balance = ctx.accounts.vault_token_account.amount;
        if balance > 0 {
            let signer_seeds: &[&[&[u8]]] = &[&[VAULT_SEED, &asset_id, &[v.bump]]];

            token_interface::burn(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    token_interface::Burn {
                        mint: ctx.accounts.fraction_mint.to_account_info(),
                        from: ctx.accounts.vault_token_account.to_account_info(),
                        authority: ctx.accounts.vault.to_account_info(),
                    },
                    signer_seeds,
                ),
                balance,
            )?;
        }

        ctx.accounts.vault.status = VaultStatus::Dissolved;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
