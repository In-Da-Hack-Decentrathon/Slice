use anchor_lang::prelude::*;
use anchor_spl::token_interface::TokenAccount;

use crate::state::buyout_auction::{BuyoutAuction, BUYOUT_SEED};
use crate::state::buyout_vote::{BuyoutVote, BUYOUT_VOTE_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], buyout_id: [u8; 32])]
pub struct VoteBuyout<'info> {
    #[account(
        init,
        payer = voter,
        space = BuyoutVote::SPACE,
        seeds = [BUYOUT_VOTE_SEED, &asset_id, &buyout_id, voter.key().as_ref()],
        bump,
    )]
    pub vote: Account<'info, BuyoutVote>,

    #[account(
        mut,
        seeds = [BUYOUT_SEED, &asset_id, &buyout_id],
        bump = buyout.bump,
    )]
    pub buyout: Account<'info, BuyoutAuction>,

    /// Voter's fraction token account — balance read on-chain for vote weight
    #[account(
        token::authority = voter,
    )]
    pub voter_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(mut)]
    pub voter: Signer<'info>,

    pub system_program: Program<'info, System>,
}
