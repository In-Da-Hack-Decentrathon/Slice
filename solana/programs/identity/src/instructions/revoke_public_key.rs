use anchor_lang::prelude::*;

use crate::state::public_key_record::{PublicKeyRecord, PUBKEY_RECORD_SEED};

#[derive(Accounts)]
#[instruction(public_key: [u8; 32])]
pub struct RevokePublicKey<'info> {
    #[account(
        mut,
        seeds = [PUBKEY_RECORD_SEED, &public_key],
        bump = public_key_record.bump,
    )]
    pub public_key_record: Account<'info, PublicKeyRecord>,

    pub authority: Signer<'info>,
}
