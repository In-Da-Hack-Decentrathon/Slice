use anchor_lang::prelude::*;

use crate::error::IdentityError;
use crate::state::identity_config::{IdentityConfig, IDENTITY_CONFIG_SEED};
use crate::state::user::{User, USER_SEED};

#[derive(Accounts)]
pub struct GrantVerifierRole<'info> {
    #[account(
        mut,
        seeds = [USER_SEED, user.wallet.as_ref()],
        bump = user.bump,
    )]
    pub user: Account<'info, User>,

    #[account(
        seeds = [IDENTITY_CONFIG_SEED],
        bump = config.bump,
        constraint = oracle.key() == config.trusted_oracle @ IdentityError::UnauthorizedOracleAction,
    )]
    pub config: Account<'info, IdentityConfig>,

    pub oracle: Signer<'info>,
}
