use anchor_lang::prelude::*;

use crate::state::notary_round::{NotaryRound, NotaryRoundType, NOTARY_ROUND_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], round_type: NotaryRoundType)]
pub struct StartNotaryRound<'info> {
    #[account(
        init,
        payer = authority,
        space = NotaryRound::SPACE,
        seeds = [NOTARY_ROUND_SEED, &asset_id, &[round_type as u8]],
        bump,
    )]
    pub round: Account<'info, NotaryRound>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
