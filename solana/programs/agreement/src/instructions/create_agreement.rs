use anchor_lang::prelude::*;

use crate::state::agreement::{Agreement, AGREEMENT_SEED};

#[derive(Accounts)]
#[instruction(agreement_id: [u8; 32])]
pub struct CreateAgreement<'info> {
    #[account(
        init,
        payer = party_a,
        space = Agreement::SPACE,
        seeds = [AGREEMENT_SEED, &agreement_id],
        bump,
    )]
    pub agreement: Account<'info, Agreement>,

    #[account(mut)]
    pub party_a: Signer<'info>,

    pub system_program: Program<'info, System>,
}
