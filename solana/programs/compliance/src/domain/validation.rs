use crate::error::ComplianceError;

pub fn check_notary_quorum(
    approve_weighted: u64,
    reject_weighted: u64,
    quorum_bps: u16,
) -> bool {
    let total = approve_weighted.saturating_add(reject_weighted);
    if total == 0 {
        return false;
    }
    let lhs = (approve_weighted as u128).saturating_mul(10000);
    let rhs = (total as u128).saturating_mul(quorum_bps as u128);
    lhs > rhs
}

pub fn calculate_fee_split(
    total_raised: u64,
    min_fee: u64,
    pct_bps: u16,
) -> u64 {
    let variable = ((total_raised as u128)
        .saturating_mul(pct_bps as u128)
        / 10000) as u64;
    min_fee.saturating_add(variable)
}

pub fn calculate_seller_payout(
    total_raised: u64,
    appraiser_fee: u64,
    lawyer_fee: u64,
    notary_fee: u64,
    platform_fee: u64,
) -> u64 {
    total_raised
        .saturating_sub(appraiser_fee)
        .saturating_sub(lawyer_fee)
        .saturating_sub(notary_fee)
        .saturating_sub(platform_fee)
}

pub fn assert_not_finalized(is_finalized: bool) -> Result<(), ComplianceError> {
    if is_finalized {
        return Err(ComplianceError::RoundAlreadyFinalized);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_check_notary_quorum_passes() {
        assert!(check_notary_quorum(7000, 3000, 5000));
    }

    #[test]
    fn test_check_notary_quorum_fails() {
        assert!(!check_notary_quorum(4000, 6000, 5000));
    }

    #[test]
    fn test_check_notary_quorum_exact_boundary() {
        assert!(!check_notary_quorum(5000, 5000, 5000));
    }

    #[test]
    fn test_check_notary_quorum_zero() {
        assert!(!check_notary_quorum(0, 0, 5000));
    }

    #[test]
    fn test_calculate_fee_split() {
        // min_fee = 1000, total = 100_000, 1% = 1000 => total 2000
        assert_eq!(calculate_fee_split(100_000, 1000, 100), 2000);
    }

    #[test]
    fn test_calculate_fee_split_zero_raised() {
        assert_eq!(calculate_fee_split(0, 500, 100), 500);
    }

    #[test]
    fn test_calculate_seller_payout() {
        let payout = calculate_seller_payout(100_000, 2000, 2000, 1000, 1000);
        assert_eq!(payout, 94_000);
    }

    #[test]
    fn test_calculate_seller_payout_fees_exceed() {
        let payout = calculate_seller_payout(1000, 500, 500, 500, 500);
        assert_eq!(payout, 0); // saturating_sub floors at 0
    }

    #[test]
    fn test_assert_not_finalized_passes() {
        assert!(assert_not_finalized(false).is_ok());
    }

    #[test]
    fn test_assert_not_finalized_fails() {
        assert!(matches!(
            assert_not_finalized(true),
            Err(ComplianceError::RoundAlreadyFinalized)
        ));
    }
}
