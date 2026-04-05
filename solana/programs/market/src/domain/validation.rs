use crate::error::MarketError;

pub fn assert_market_active(is_active: bool) -> Result<(), MarketError> {
    if !is_active {
        return Err(MarketError::MarketNotActive);
    }
    Ok(())
}

pub fn validate_trade_amounts(token_amount: u64, quote_amount: u64) -> Result<(), MarketError> {
    if token_amount == 0 || quote_amount == 0 {
        return Err(MarketError::ZeroTradeAmount);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assert_market_active_passes() {
        assert!(assert_market_active(true).is_ok());
    }

    #[test]
    fn test_assert_market_active_fails() {
        assert!(matches!(
            assert_market_active(false),
            Err(MarketError::MarketNotActive)
        ));
    }

    #[test]
    fn test_validate_trade_amounts_valid() {
        assert!(validate_trade_amounts(100, 5000).is_ok());
    }

    #[test]
    fn test_validate_trade_amounts_zero_token() {
        assert!(matches!(
            validate_trade_amounts(0, 5000),
            Err(MarketError::ZeroTradeAmount)
        ));
    }

    #[test]
    fn test_validate_trade_amounts_zero_quote() {
        assert!(matches!(
            validate_trade_amounts(100, 0),
            Err(MarketError::ZeroTradeAmount)
        ));
    }
}
