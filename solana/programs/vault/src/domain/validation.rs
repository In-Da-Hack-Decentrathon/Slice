use crate::error::VaultError;
use crate::state::vault_account::VaultStatus;

pub fn assert_vault_active(status: VaultStatus) -> Result<(), VaultError> {
    if status != VaultStatus::Active {
        return Err(VaultError::VaultNotActive);
    }
    Ok(())
}

pub fn calculate_token_price(minimum_price: u64, total_supply: u64) -> u64 {
    if total_supply == 0 {
        return 0;
    }
    minimum_price.checked_div(total_supply).unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assert_vault_active_passes() {
        assert!(assert_vault_active(VaultStatus::Active).is_ok());
    }

    #[test]
    fn test_assert_vault_active_fails_dissolved() {
        assert!(matches!(
            assert_vault_active(VaultStatus::Dissolved),
            Err(VaultError::VaultNotActive)
        ));
    }

    #[test]
    fn test_calculate_token_price() {
        assert_eq!(calculate_token_price(100_000, 10_000), 10);
        assert_eq!(calculate_token_price(1_000_000, 100), 10_000);
    }

    #[test]
    fn test_calculate_token_price_zero_supply() {
        assert_eq!(calculate_token_price(100_000, 0), 0);
    }

    #[test]
    fn test_calculate_token_price_rounding() {
        assert_eq!(calculate_token_price(100, 3), 33); // floor division
    }
}
