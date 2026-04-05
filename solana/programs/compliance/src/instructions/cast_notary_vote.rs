use anchor_lang::prelude::*;

use identity::state::user::{User, USER_SEED};
use identity::state::user_reputation::{UserReputation, REPUTATION_SEED};

use crate::state::notary_round::{NotaryRound, NotaryRoundType, NOTARY_ROUND_SEED};
use crate::state::notary_vote::{NotaryVote, NOTARY_VOTE_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], round_type: NotaryRoundType)]
pub struct CastNotaryVote<'info> {
    #[account(
        init_if_needed,
        payer = notary,
        space = NotaryVote::SPACE,
        seeds = [NOTARY_VOTE_SEED, &asset_id, &[round_type as u8], notary.key().as_ref()],
        bump,
    )]
    pub vote: Account<'info, NotaryVote>,

    #[account(
        mut,
        seeds = [NOTARY_ROUND_SEED, &asset_id, &[round_type as u8]],
        bump = round.bump,
    )]
    pub round: Account<'info, NotaryRound>,

    #[account(
        seeds = [USER_SEED, notary.key().as_ref()],
        bump = user.bump,
        seeds::program = identity_program.key(),
    )]
    pub user: Account<'info, User>,

    #[account(
        seeds = [REPUTATION_SEED, notary.key().as_ref()],
        bump = reputation.bump,
        seeds::program = identity_program.key(),
    )]
    pub reputation: Account<'info, UserReputation>,

    /// CHECK: Identity program for cross-program PDA validation
    pub identity_program: UncheckedAccount<'info>,

    #[account(mut)]
    pub notary: Signer<'info>,

    pub system_program: Program<'info, System>,
}
