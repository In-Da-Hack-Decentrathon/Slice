use crate::error::AssetRegistryError;
use crate::state::asset::{
    AssetStatus, MAX_DESCRIPTION_LEN, MAX_VERIFICATION_THRESHOLD, MIN_VERIFICATION_THRESHOLD,
};

pub fn validate_description_length(description: &str) -> Result<(), AssetRegistryError> {
    if description.len() > MAX_DESCRIPTION_LEN {
        return Err(AssetRegistryError::DescriptionTooLong);
    }
    Ok(())
}

pub fn validate_threshold(threshold: u8) -> Result<(), AssetRegistryError> {
    if threshold < MIN_VERIFICATION_THRESHOLD || threshold > MAX_VERIFICATION_THRESHOLD {
        return Err(AssetRegistryError::InvalidThreshold);
    }
    Ok(())
}

pub fn copy_description_to_buffer(desc: &str) -> ([u8; MAX_DESCRIPTION_LEN], u8) {
    let bytes = desc.as_bytes();
    let len = bytes.len().min(MAX_DESCRIPTION_LEN);
    let mut buffer = [0u8; MAX_DESCRIPTION_LEN];
    buffer[..len].copy_from_slice(&bytes[..len]);
    (buffer, len as u8)
}

pub fn assert_asset_verified(status: AssetStatus) -> Result<(), AssetRegistryError> {
    if status != AssetStatus::Verified {
        return Err(AssetRegistryError::AssetNotVerified);
    }
    Ok(())
}

pub fn assert_asset_not_locked(status: AssetStatus) -> Result<(), AssetRegistryError> {
    if status == AssetStatus::LockedInContract {
        return Err(AssetRegistryError::AssetLocked);
    }
    Ok(())
}

pub fn assert_not_fully_verified(
    count: u8,
    threshold: u8,
) -> Result<(), AssetRegistryError> {
    if count >= threshold {
        return Err(AssetRegistryError::AlreadyFullyVerified);
    }
    Ok(())
}

pub fn has_reached_threshold(count: u8, threshold: u8) -> bool {
    count >= threshold
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_validate_description_length_valid() {
        assert!(validate_description_length("ipfs://QmXy123").is_ok());
    }

    #[test]
    fn test_validate_description_length_exceeds_max() {
        let desc = "a".repeat(MAX_DESCRIPTION_LEN + 1);
        assert!(matches!(
            validate_description_length(&desc),
            Err(AssetRegistryError::DescriptionTooLong)
        ));
    }

    #[test]
    fn test_validate_threshold_valid() {
        assert!(validate_threshold(1).is_ok());
        assert!(validate_threshold(5).is_ok());
        assert!(validate_threshold(10).is_ok());
    }

    #[test]
    fn test_validate_threshold_zero() {
        assert!(matches!(
            validate_threshold(0),
            Err(AssetRegistryError::InvalidThreshold)
        ));
    }

    #[test]
    fn test_validate_threshold_exceeds_max() {
        assert!(matches!(
            validate_threshold(11),
            Err(AssetRegistryError::InvalidThreshold)
        ));
    }

    #[test]
    fn test_copy_description_to_buffer_correct() {
        let (buffer, len) = copy_description_to_buffer("ipfs://QmXy");
        assert_eq!(len, 11);
        assert_eq!(&buffer[..11], b"ipfs://QmXy");
    }

    #[test]
    fn test_assert_asset_verified_passes() {
        assert!(assert_asset_verified(AssetStatus::Verified).is_ok());
    }

    #[test]
    fn test_assert_asset_verified_fails_pending() {
        assert!(matches!(
            assert_asset_verified(AssetStatus::PendingVerification),
            Err(AssetRegistryError::AssetNotVerified)
        ));
    }

    #[test]
    fn test_assert_asset_not_locked_passes() {
        assert!(assert_asset_not_locked(AssetStatus::Verified).is_ok());
    }

    #[test]
    fn test_assert_asset_not_locked_fails() {
        assert!(matches!(
            assert_asset_not_locked(AssetStatus::LockedInContract),
            Err(AssetRegistryError::AssetLocked)
        ));
    }

    #[test]
    fn test_has_reached_threshold() {
        assert!(!has_reached_threshold(0, 3));
        assert!(!has_reached_threshold(2, 3));
        assert!(has_reached_threshold(3, 3));
        assert!(has_reached_threshold(4, 3));
    }

    #[test]
    fn test_assert_not_fully_verified_passes() {
        assert!(assert_not_fully_verified(0, 3).is_ok());
        assert!(assert_not_fully_verified(2, 3).is_ok());
    }

    #[test]
    fn test_assert_not_fully_verified_fails() {
        assert!(matches!(
            assert_not_fully_verified(3, 3),
            Err(AssetRegistryError::AlreadyFullyVerified)
        ));
    }
}
