use anchor_lang::prelude::*;

#[error_code]
pub enum ValidationError {
    #[msg("Signature verification failed")]
    InvalidSignature,

    #[msg("Public key is not active")]
    PublicKeyInactive,

    #[msg("Signer does not have verifier role")]
    NotVerifier,

    #[msg("Verifier already signed this asset")]
    AlreadyVerified,

    #[msg("Verification threshold already reached")]
    ThresholdReached,

    #[msg("Public key owner mismatch")]
    OwnerMismatch,
}
