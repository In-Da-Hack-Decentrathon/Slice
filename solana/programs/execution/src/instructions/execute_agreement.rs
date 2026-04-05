use anchor_lang::prelude::*;

use agreement::state::agreement::{Agreement, AGREEMENT_SEED};

#[derive(Accounts)]
pub struct ExecuteAgreement<'info> {
    #[account(
        mut,
        seeds = [AGREEMENT_SEED, &agreement.agreement_id],
        bump = agreement.bump,
        seeds::program = agreement_program.key(),
    )]
    pub agreement: Account<'info, Agreement>,

    pub caller: Signer<'info>,

    /// CHECK: Agreement program for cross-program PDA validation
    pub agreement_program: UncheckedAccount<'info>,
}
