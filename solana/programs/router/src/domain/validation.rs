use crate::error::RouterError;

pub fn assert_kyc_valid(
    is_valid: bool,
    expires_at: i64,
    current_time: i64,
) -> Result<(), RouterError> {
    if !is_valid {
        return Err(RouterError::KycRequired);
    }
    if current_time > expires_at {
        return Err(RouterError::KycExpired);
    }
    Ok(())
}

pub fn is_mock_operator_allowed(
    is_devnet: bool,
    signer: &[u8; 32],
    mock_operator: Option<&[u8; 32]>,
) -> bool {
    if !is_devnet {
        return false;
    }
    match mock_operator {
        Some(operator) => signer == operator,
        None => false,
    }
}

pub fn assert_mock_operator_valid(
    is_devnet: bool,
    signer: &[u8; 32],
    mock_operator: Option<&[u8; 32]>,
) -> Result<(), RouterError> {
    if !is_devnet {
        return Err(RouterError::MockOperatorNotAllowed);
    }
    match mock_operator {
        Some(op) if signer == op => Ok(()),
        _ => Err(RouterError::Unauthorized),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_kyc_valid_passes() {
        assert!(assert_kyc_valid(true, 1_000_000, 500_000).is_ok());
    }

    #[test]
    fn test_kyc_valid_fails_not_valid() {
        assert!(matches!(
            assert_kyc_valid(false, 1_000_000, 500_000),
            Err(RouterError::KycRequired)
        ));
    }

    #[test]
    fn test_kyc_valid_fails_expired() {
        assert!(matches!(
            assert_kyc_valid(true, 500_000, 1_000_000),
            Err(RouterError::KycExpired)
        ));
    }

    #[test]
    fn test_kyc_valid_boundary_exact() {
        assert!(assert_kyc_valid(true, 500_000, 500_000).is_ok());
    }

    #[test]
    fn test_kyc_valid_boundary_one_past() {
        assert!(matches!(
            assert_kyc_valid(true, 500_000, 500_001),
            Err(RouterError::KycExpired)
        ));
    }

    #[test]
    fn test_mock_operator_allowed_devnet() {
        let signer = [1u8; 32];
        assert!(is_mock_operator_allowed(true, &signer, Some(&signer)));
    }

    #[test]
    fn test_mock_operator_denied_mainnet() {
        let signer = [1u8; 32];
        assert!(!is_mock_operator_allowed(false, &signer, Some(&signer)));
    }

    #[test]
    fn test_mock_operator_denied_wrong_signer() {
        let signer = [1u8; 32];
        let operator = [2u8; 32];
        assert!(!is_mock_operator_allowed(true, &signer, Some(&operator)));
    }

    #[test]
    fn test_mock_operator_denied_none() {
        let signer = [1u8; 32];
        assert!(!is_mock_operator_allowed(true, &signer, None));
    }

    #[test]
    fn test_assert_mock_valid_devnet() {
        let signer = [1u8; 32];
        assert!(assert_mock_operator_valid(true, &signer, Some(&signer)).is_ok());
    }

    #[test]
    fn test_assert_mock_valid_fails_mainnet() {
        let signer = [1u8; 32];
        assert!(matches!(
            assert_mock_operator_valid(false, &signer, Some(&signer)),
            Err(RouterError::MockOperatorNotAllowed)
        ));
    }

    #[test]
    fn test_assert_mock_valid_fails_wrong_signer() {
        let signer = [1u8; 32];
        let operator = [2u8; 32];
        assert!(matches!(
            assert_mock_operator_valid(true, &signer, Some(&operator)),
            Err(RouterError::Unauthorized)
        ));
    }
}
