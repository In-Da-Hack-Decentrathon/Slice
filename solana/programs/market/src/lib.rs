use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;

declare_id!("GzvNK4NGR9pRxa9obAdenGEu9wws2bF8ZhsrHrhRYuRN");

#[program]
pub mod market {
    use super::*;
    use crate::error::MarketError;
    use crate::state::settlement_batch::SettlementStatus;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn initialize_market(
        ctx: Context<InitializeMarket>,
        fraction_mint: Pubkey,
        asset_id: [u8; 32],
        quote_mint: Pubkey,
        settlement_authority: Pubkey,
    ) -> Result<()> {
        let c = &mut ctx.accounts.config;
        c.version = 1;
        c.fraction_mint = fraction_mint;
        c.asset_id = asset_id;
        c.quote_mint = quote_mint;
        c.settlement_authority = settlement_authority;
        c.is_active = true;
        c.total_volume = 0;
        c.trade_count = 0;
        c.last_trade_price = 0;
        c.last_trade_at = 0;
        c.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn settle_trades(
        ctx: Context<SettleTrades>,
        fraction_mint: Pubkey,
        batch_id: [u8; 32],
        trades_count: u16,
        total_volume: u64,
    ) -> Result<()> {
        require!(trades_count > 0, MarketError::EmptyBatch);
        let now = Clock::get()?.unix_timestamp;

        let b = &mut ctx.accounts.batch;
        b.version = 1;
        b.fraction_mint = fraction_mint;
        b.batch_id = batch_id;
        b.trades_count = trades_count;
        b.total_volume = total_volume;
        b.settled_at = now;
        b.status = SettlementStatus::Settled;
        b.bump = ctx.bumps.batch;

        let config = &mut ctx.accounts.config;
        config.total_volume = config.total_volume.saturating_add(total_volume);
        config.trade_count = config.trade_count.saturating_add(trades_count as u64);
        config.last_trade_at = now;
        Ok(())
    }

    pub fn pause_market(
        ctx: Context<PauseMarket>,
        _fraction_mint: Pubkey,
        paused: bool,
    ) -> Result<()> {
        ctx.accounts.config.is_active = !paused;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
