use anchor_lang::prelude::*;

#[error_code]
pub enum IdentityError {
    #[msg("User already registered")]
    UserAlreadyExists,

    #[msg("User not found")]
    UserNotFound,

    #[msg("KYC attestation is not valid")]
    KycNotPassed,

    #[msg("Only oracle can perform this action")]
    UnauthorizedOracleAction,

    #[msg("Public key already registered")]
    PublicKeyAlreadyExists,

    #[msg("Public key has been revoked")]
    PublicKeyRevoked,

    #[msg("User does not have verifier role")]
    NotVerifier,

    #[msg("KYC attestation has expired")]
    KycExpired,

    #[msg("Unsupported KYC provider")]
    UnsupportedKycProvider,

    #[msg("Invalid role assignment")]
    InvalidRole,

    #[msg("Reputation already initialized")]
    ReputationAlreadyExists,

    #[msg("User already has Regular role")]
    AlreadyRegular,

    #[msg("Cannot update to Regular — use revoke_role")]
    UseRevokeForRegular,

    #[msg("Cannot update to the same role")]
    RoleUnchanged,
}
