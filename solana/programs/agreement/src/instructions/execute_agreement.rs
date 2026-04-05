use anchor_lang::prelude::*;

use crate::error::AgreementError;
use crate::state::agreement::{Agreement, AGREEMENT_SEED};

#[derive(Accounts)]
pub struct ExecuteAgreement<'info> {
    #[account(
        mut,
        seeds = [AGREEMENT_SEED, &agreement.agreement_id],
        bump = agreement.bump,
        constraint = party_a.key() == agreement.party_a @ AgreementError::UnauthorizedCancel,
    )]
    pub agreement: Account<'info, Agreement>,

    /// CHECK: Validated via constraint on agreement.party_a
    #[account(mut)]
    pub party_a: UncheckedAccount<'info>,

    /// CHECK: Validated in handler against agreement.party_b
    #[account(mut)]
    pub party_b: UncheckedAccount<'info>,

    pub caller: Signer<'info>,
}
