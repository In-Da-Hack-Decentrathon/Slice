use anchor_lang::prelude::*;

use crate::error::IdentityError;
use crate::state::identity_config::{IdentityConfig, IDENTITY_CONFIG_SEED};
use crate::state::user::{User, USER_SEED};

#[derive(Accounts)]
pub struct RegisterUser<'info> {
    #[account(
        init,
        payer = oracle,
        space = User::SPACE,
        seeds = [USER_SEED, wallet.key().as_ref()],
        bump,
    )]
    pub user: Account<'info, User>,

    /// CHECK: The wallet being registered
    pub wallet: UncheckedAccount<'info>,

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
