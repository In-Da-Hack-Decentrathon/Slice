use anchor_lang::prelude::*;

#[error_code]
pub enum MarketError {
    #[msg("Market is not active")]
    MarketNotActive,

    #[msg("Not the settlement authority")]
    NotSettlementAuthority,

    #[msg("Batch already settled")]
    BatchAlreadySettled,

    #[msg("No trades in batch")]
    EmptyBatch,

    #[msg("Invalid trade signature")]
    InvalidTradeSignature,

    #[msg("Trade amount is zero")]
    ZeroTradeAmount,

    #[msg("Market is paused")]
    MarketPaused,
}
