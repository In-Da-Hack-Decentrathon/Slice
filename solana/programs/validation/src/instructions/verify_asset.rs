use anchor_lang::prelude::*;
use anchor_lang::solana_program::sysvar::instructions as ix_sysvar;

use asset_registry::state::asset::{Asset, ASSET_SEED};
use asset_registry::state::asset_verification::{AssetVerification, ASSET_VERIFICATION_SEED};
use identity::state::public_key_record::{PublicKeyRecord, PUBKEY_RECORD_SEED};
use identity::state::user::{User, USER_SEED};

#[derive(Accounts)]
#[instruction(asset_id: [u8; 32], public_key: [u8; 32], signature: [u8; 64], verifier_name_hash: [u8; 32])]
pub struct VerifyAsset<'info> {
    #[account(
        init,
        payer = verifier,
        space = AssetVerification::SPACE,
        seeds = [
            ASSET_VERIFICATION_SEED,
            &asset_id,
            &[asset.verification_count],
        ],
        bump,
    )]
    pub asset_verification: Account<'info, AssetVerification>,

    #[account(
        mut,
        seeds = [ASSET_SEED, &asset_id],
        bump = asset.bump,
    )]
    pub asset: Account<'info, Asset>,

    #[account(
        seeds = [PUBKEY_RECORD_SEED, &public_key],
        bump = public_key_record.bump,
        seeds::program = identity_program.key(),
    )]
    pub public_key_record: Account<'info, PublicKeyRecord>,

    #[account(
        seeds = [USER_SEED, verifier.key().as_ref()],
        bump = user.bump,
        seeds::program = identity_program.key(),
    )]
    pub user: Account<'info, User>,

    #[account(mut)]
    pub verifier: Signer<'info>,

    /// CHECK: Identity program for cross-program PDA validation
    pub identity_program: UncheckedAccount<'info>,

    /// CHECK: Instructions sysvar for Ed25519 signature introspection
    #[account(address = ix_sysvar::ID)]
    pub instructions_sysvar: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}
