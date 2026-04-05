use anchor_lang::prelude::*;

#[error_code]
pub enum VaultError {
    #[msg("Asset is not in Evaluated status")]
    AssetNotEvaluated,

    #[msg("Caller is not the asset owner")]
    NotAssetOwner,

    #[msg("Vault already exists for this asset")]
    VaultAlreadyExists,

    #[msg("Vault is not in Active status")]
    VaultNotActive,

    #[msg("Total supply must be greater than zero")]
    InvalidTotalSupply,

    #[msg("Mint authority mismatch")]
    MintAuthorityMismatch,

    #[msg("Cannot dissolve an active vault without buyout")]
    CannotDissolveActiveVault,

    #[msg("Asset minimum price does not cover operational fees")]
    PriceBelowFees,
}
