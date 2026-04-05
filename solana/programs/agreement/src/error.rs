use anchor_lang::prelude::*;

#[error_code]
pub enum AgreementError {
    #[msg("Asset is not verified — cannot create agreement")]
    AssetNotVerified,

    #[msg("Asset is already locked in another contract")]
    AssetAlreadyLocked,

    #[msg("Only PartyA can cancel a proposed agreement")]
    UnauthorizedCancel,

    #[msg("Agreement not in expected status")]
    InvalidAgreementStatus,

    #[msg("Only PartyB can accept the agreement")]
    UnauthorizedAccept,

    #[msg("Expiration time must be in the future")]
    ExpirationInPast,

    #[msg("Barter requires AssetB to be specified")]
    BarterRequiresAssetB,

    #[msg("Direct transfer should not have AssetB")]
    DirectTransferNoAssetB,

    #[msg("PartyB wallet not specified")]
    PartyBNotSpecified,

    #[msg("Sale requires payment from PartyB")]
    SaleRequiresPayment,

    #[msg("Sale should not have AssetB")]
    SaleNoAssetB,

    #[msg("Gift should not have any payment or AssetB")]
    GiftNoCounterpartyObligation,

    #[msg("BarterWithSurcharge requires both AssetB and payment")]
    SurchargeRequiresAssetAndPayment,

    #[msg("Agreement must include at least one asset or payment per side")]
    EmptyOffer,

    #[msg("Payment amount must be greater than zero")]
    ZeroPaymentAmount,
}
