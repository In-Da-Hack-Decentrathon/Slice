use anchor_lang::prelude::*;

use crate::state::public_key_record::{PublicKeyRecord, PUBKEY_RECORD_SEED};
use crate::state::user::{User, USER_SEED};

#[derive(Accounts)]
#[instruction(public_key: [u8; 32], owner_name_hash: [u8; 32])]
pub struct AddPublicKey<'info> {
    #[account(
        init,
        payer = owner,
        space = PublicKeyRecord::SPACE,
        seeds = [PUBKEY_RECORD_SEED, &public_key],
        bump,
    )]
    pub public_key_record: Account<'info, PublicKeyRecord>,

    #[account(
        seeds = [USER_SEED, owner.key().as_ref()],
        bump = user.bump,
    )]
    pub user: Account<'info, User>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
}
