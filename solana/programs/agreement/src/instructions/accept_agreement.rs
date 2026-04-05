use anchor_lang::prelude::*;

use crate::state::agreement::{Agreement, AGREEMENT_SEED};

#[derive(Accounts)]
pub struct AcceptAgreement<'info> {
    #[account(
        mut,
        seeds = [AGREEMENT_SEED, &agreement.agreement_id],
        bump = agreement.bump,
    )]
    pub agreement: Account<'info, Agreement>,

    #[account(mut)]
    pub party_b: Signer<'info>,

    pub system_program: Program<'info, System>,
}
