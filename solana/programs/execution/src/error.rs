use anchor_lang::prelude::*;

#[error_code]
pub enum ExecutionError {
    #[msg("Agreement is not in ACCEPTED_AND_LOCKED status")]
    NotAccepted,

    #[msg("Agreement has not expired yet")]
    NotExpired,

    #[msg("Agreement already executed or reverted")]
    AlreadyFinalized,
}
