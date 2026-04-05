use anchor_lang::prelude::*;

use crate::error::IdentityError;
use crate::state::identity_config::{IdentityConfig, IDENTITY_CONFIG_SEED};
use crate::state::user::{User, UserRole, USER_SEED};
use crate::state::user_reputation::{UserReputation, REPUTATION_SEED};

#[derive(Accounts)]
#[instruction(new_role: UserRole)]
pub struct UpdateRole<'info> {
    #[account(
        mut,
        seeds = [USER_SEED, user.wallet.as_ref()],
        bump = user.bump,
    )]
    pub user: Account<'info, User>,

    #[account(
        init_if_needed,
        payer = oracle,
        space = UserReputation::SPACE,
        seeds = [REPUTATION_SEED, user.wallet.as_ref()],
        bump,
    )]
    pub reputation: Account<'info, UserReputation>,

    #[account(
        seeds = [IDENTITY_CONFIG_SEED],
        bump = config.bump,
        constraint = oracle.key() == config.trusted_oracle @ IdentityError::UnauthorizedOracleAction,
    )]
    pub config: Account<'info, IdentityConfig>,

    #[account(mut)]
    pub oracle: Signer<'info>,

    pub system_program: Program<'info, System>,
}
