use anchor_lang::prelude::*;

#[error_code]
pub enum AssetRegistryError {
    #[msg("Asset already exists")]
    AssetAlreadyExists,

    #[msg("Asset not found")]
    AssetNotFound,

    #[msg("Asset is not verified — cannot use in agreements")]
    AssetNotVerified,

    #[msg("Asset is locked in a contract")]
    AssetLocked,

    #[msg("Description exceeds maximum length (128 bytes)")]
    DescriptionTooLong,

    #[msg("Verification threshold must be between 1 and 10")]
    InvalidThreshold,

    #[msg("Caller is not the asset owner")]
    NotAssetOwner,

    #[msg("Asset already fully verified")]
    AlreadyFullyVerified,

    #[msg("Invalid asset status transition")]
    InvalidStatusTransition,

    #[msg("Attribute key too long (max 32 bytes)")]
    AttributeKeyTooLong,

    #[msg("Attribute value too long (max 256 bytes)")]
    AttributeValueTooLong,

    #[msg("Asset cannot be cancelled in current status")]
    CannotCancel,
}
