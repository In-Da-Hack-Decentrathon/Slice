use crate::error::ExecutionError;

pub fn assert_not_finalized(is_finalized: bool) -> Result<(), ExecutionError> {
    if is_finalized {
        return Err(ExecutionError::AlreadyFinalized);
    }
    Ok(())
}

pub fn assert_expired(
    expiration_time: i64,
    current_time: i64,
) -> Result<(), ExecutionError> {
    if current_time <= expiration_time {
        return Err(ExecutionError::NotExpired);
    }
    Ok(())
}

pub fn assert_accepted(is_accepted: bool) -> Result<(), ExecutionError> {
    if !is_accepted {
        return Err(ExecutionError::NotAccepted);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assert_not_finalized_passes() {
        assert!(assert_not_finalized(false).is_ok());
    }

    #[test]
    fn test_assert_not_finalized_fails() {
        assert!(matches!(
            assert_not_finalized(true),
            Err(ExecutionError::AlreadyFinalized)
        ));
    }

    #[test]
    fn test_assert_expired_passes() {
        assert!(assert_expired(100, 200).is_ok());
    }

    #[test]
    fn test_assert_expired_fails_not_yet() {
        assert!(matches!(
            assert_expired(200, 100),
            Err(ExecutionError::NotExpired)
        ));
    }

    #[test]
    fn test_assert_expired_fails_exact_boundary() {
        assert!(matches!(
            assert_expired(100, 100),
            Err(ExecutionError::NotExpired)
        ));
    }

    #[test]
    fn test_assert_accepted_passes() {
        assert!(assert_accepted(true).is_ok());
    }

    #[test]
    fn test_assert_accepted_fails() {
        assert!(matches!(
            assert_accepted(false),
            Err(ExecutionError::NotAccepted)
        ));
    }
}
