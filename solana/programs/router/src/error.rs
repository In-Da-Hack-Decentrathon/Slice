use anchor_lang::prelude::*;

#[error_code]
pub enum RouterError {
    #[msg("Platform is paused")]
    PlatformPaused,

    #[msg("Unauthorized — not the diamond authority")]
    Unauthorized,

    #[msg("Invalid facet program address")]
    InvalidFacetAddress,

    #[msg("CPI call to facet failed")]
    CpiCallFailed,

    #[msg("User not registered")]
    UserNotRegistered,

    #[msg("User KYC required")]
    KycRequired,

    #[msg("KYC attestation has expired")]
    KycExpired,

    #[msg("KYC provider is not trusted")]
    KycProviderNotTrusted,

    #[msg("Mock operator not allowed on mainnet")]
    MockOperatorNotAllowed,
}
