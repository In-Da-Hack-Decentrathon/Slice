use crate::error::AppraisalError;

pub fn compute_median(values: &mut [u64]) -> u64 {
    let len = values.len();
    if len == 0 {
        return 0;
    }
    // Insertion sort — max 11 elements, ~55 comparisons, well within CU budget
    for i in 1..len {
        let key = values[i];
        let mut j = i;
        while j > 0 && values[j - 1] > key {
            values[j] = values[j - 1];
            j -= 1;
        }
        values[j] = key;
    }
    if len % 2 == 1 {
        values[len / 2]
    } else {
        values[len / 2 - 1]
            .checked_add(values[len / 2])
            .unwrap_or(u64::MAX)
            / 2
    }
}

pub fn is_outlier(value: u64, median: u64, threshold_bps: u16) -> bool {
    if median == 0 {
        return false;
    }
    let diff = if value > median {
        value.saturating_sub(median)
    } else {
        median.saturating_sub(value)
    };
    // diff / median > threshold_bps / 10000
    // => diff * 10000 > median * threshold_bps
    let lhs = (diff as u128).saturating_mul(10000);
    let rhs = (median as u128).saturating_mul(threshold_bps as u128);
    lhs > rhs
}

pub fn verify_commitment(
    price: u64,
    min_holders: u8,
    salt: &[u8; 32],
    expected: &[u8; 32],
) -> bool {
    use anchor_lang::solana_program::keccak;
    let mut data = Vec::with_capacity(41);
    data.extend_from_slice(&price.to_le_bytes());
    data.push(min_holders);
    data.extend_from_slice(salt);
    let hash = keccak::hash(&data);
    hash.0 == *expected
}

pub fn compute_slash_amount(stake: u64, slash_rate_bps: u16) -> u64 {
    ((stake as u128)
        .saturating_mul(slash_rate_bps as u128)
        / 10000) as u64
}

pub fn assert_round_commit_phase(
    status: crate::state::appraisal_round::AppraisalRoundStatus,
) -> Result<(), AppraisalError> {
    if status != crate::state::appraisal_round::AppraisalRoundStatus::CommitPhase {
        return Err(AppraisalError::RoundNotInCommitPhase);
    }
    Ok(())
}

pub fn assert_round_reveal_phase(
    status: crate::state::appraisal_round::AppraisalRoundStatus,
) -> Result<(), AppraisalError> {
    if status != crate::state::appraisal_round::AppraisalRoundStatus::RevealPhase {
        return Err(AppraisalError::RoundNotInRevealPhase);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_compute_median_odd() {
        let mut vals = [100, 300, 200u64];
        assert_eq!(compute_median(&mut vals), 200);
    }

    #[test]
    fn test_compute_median_even() {
        let mut vals = [100, 200, 300, 400u64];
        assert_eq!(compute_median(&mut vals), 250);
    }

    #[test]
    fn test_compute_median_single() {
        let mut vals = [42u64];
        assert_eq!(compute_median(&mut vals), 42);
    }

    #[test]
    fn test_compute_median_empty() {
        let mut vals: [u64; 0] = [];
        assert_eq!(compute_median(&mut vals), 0);
    }

    #[test]
    fn test_compute_median_eleven_values() {
        let mut vals = [11, 7, 3, 9, 1, 5, 8, 2, 10, 6, 4u64];
        assert_eq!(compute_median(&mut vals), 6);
    }

    #[test]
    fn test_is_outlier_within_threshold() {
        assert!(!is_outlier(105_000, 100_000, 2000)); // 5% deviation, 20% threshold
    }

    #[test]
    fn test_is_outlier_above_threshold() {
        assert!(is_outlier(500_000, 100_000, 2000)); // 400% deviation, 20% threshold
    }

    #[test]
    fn test_is_outlier_below_threshold() {
        assert!(is_outlier(10_000, 100_000, 2000)); // 90% below, 20% threshold
    }

    #[test]
    fn test_is_outlier_exact_boundary() {
        assert!(!is_outlier(120_000, 100_000, 2000)); // exactly 20%, threshold is >20%
    }

    #[test]
    fn test_is_outlier_zero_median() {
        assert!(!is_outlier(100, 0, 2000));
    }

    #[test]
    fn test_verify_commitment_valid() {
        use anchor_lang::solana_program::keccak;
        let price: u64 = 100_000;
        let min_holders: u8 = 5;
        let salt = [42u8; 32];
        let mut data = Vec::with_capacity(41);
        data.extend_from_slice(&price.to_le_bytes());
        data.push(min_holders);
        data.extend_from_slice(&salt);
        let hash = keccak::hash(&data);
        assert!(verify_commitment(price, min_holders, &salt, &hash.0));
    }

    #[test]
    fn test_verify_commitment_invalid() {
        let salt = [42u8; 32];
        let wrong_hash = [0u8; 32];
        assert!(!verify_commitment(100_000, 5, &salt, &wrong_hash));
    }

    #[test]
    fn test_compute_slash_amount() {
        assert_eq!(compute_slash_amount(1_000_000, 1000), 100_000); // 10%
        assert_eq!(compute_slash_amount(1_000_000, 5000), 500_000); // 50%
        assert_eq!(compute_slash_amount(0, 5000), 0);
    }
}
