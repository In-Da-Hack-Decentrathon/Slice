use anchor_lang::prelude::*;

use crate::error::AuctionError;
use crate::state::buyout_auction::{BuyoutAuction, BUYOUT_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], buyout_id: [u8; 32])]
pub struct FinalizeBuyout<'info> {
    #[account(
        mut,
        seeds = [BUYOUT_SEED, &asset_id, &buyout_id],
        bump = buyout.bump,
    )]
    pub buyout: Account<'info, BuyoutAuction>,

    /// CHECK: Validated against buyout.proposer; receives deposit refund on rejection
    #[account(
        mut,
        constraint = proposer.key() == buyout.proposer @ AuctionError::NotBuyoutProposer,
    )]
    pub proposer: UncheckedAccount<'info>,

    pub caller: Signer<'info>,
}
