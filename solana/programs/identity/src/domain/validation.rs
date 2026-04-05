use crate::error::IdentityError;
use crate::state::user::UserRole;

pub fn assert_is_verifier(role: UserRole) -> Result<(), IdentityError> {
    if role != UserRole::Verifier {
        return Err(IdentityError::NotVerifier);
    }
    Ok(())
}

pub fn assert_key_active(is_active: bool) -> Result<(), IdentityError> {
    if !is_active {
        return Err(IdentityError::PublicKeyRevoked);
    }
    Ok(())
}

pub fn assert_has_role(role: UserRole, expected: UserRole) -> Result<(), IdentityError> {
    if role != expected {
        return Err(IdentityError::InvalidRole);
    }
    Ok(())
}

pub fn calculate_vote_weight(rating_score: i32) -> u64 {
    let base: i64 = 10000;
    let adjustment = (rating_score as i64).saturating_mul(10);
    let weight = base.saturating_add(adjustment);
    if weight < 1000 {
        1000
    } else {
        weight as u64
    }
}

pub fn assert_not_regular(role: UserRole) -> Result<(), IdentityError> {
    if role == UserRole::Regular {
        return Err(IdentityError::AlreadyRegular);
    }
    Ok(())
}

pub fn assert_role_change_valid(
    current: UserRole,
    new_role: UserRole,
) -> Result<(), IdentityError> {
    if new_role == UserRole::Regular {
        return Err(IdentityError::UseRevokeForRegular);
    }
    if current == new_role {
        return Err(IdentityError::RoleUnchanged);
    }
    Ok(())
}

pub fn assert_kyc_attestation_valid(
    is_valid: bool,
    expires_at: i64,
    current_time: i64,
) -> Result<(), IdentityError> {
    if !is_valid {
        return Err(IdentityError::KycNotPassed);
    }
    if current_time > expires_at {
        return Err(IdentityError::KycExpired);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assert_is_verifier_passes() {
        assert!(assert_is_verifier(UserRole::Verifier).is_ok());
    }

    #[test]
    fn test_assert_is_verifier_fails_for_regular() {
        assert!(matches!(
            assert_is_verifier(UserRole::Regular),
            Err(IdentityError::NotVerifier)
        ));
    }

    #[test]
    fn test_assert_key_active_true() {
        assert!(assert_key_active(true).is_ok());
    }

    #[test]
    fn test_assert_key_active_false() {
        assert!(matches!(
            assert_key_active(false),
            Err(IdentityError::PublicKeyRevoked)
        ));
    }

    #[test]
    fn test_kyc_attestation_valid() {
        assert!(assert_kyc_attestation_valid(true, 1_000_000, 500_000).is_ok());
    }

    #[test]
    fn test_kyc_attestation_invalid() {
        assert!(matches!(
            assert_kyc_attestation_valid(false, 1_000_000, 500_000),
            Err(IdentityError::KycNotPassed)
        ));
    }

    #[test]
    fn test_kyc_attestation_expired() {
        assert!(matches!(
            assert_kyc_attestation_valid(true, 500_000, 1_000_000),
            Err(IdentityError::KycExpired)
        ));
    }

    #[test]
    fn test_kyc_attestation_boundary_exact_expiry() {
        assert!(assert_kyc_attestation_valid(true, 500_000, 500_000).is_ok());
    }

    #[test]
    fn test_assert_has_role_matches() {
        assert!(assert_has_role(UserRole::Notary, UserRole::Notary).is_ok());
        assert!(assert_has_role(UserRole::Appraiser, UserRole::Appraiser).is_ok());
        assert!(assert_has_role(UserRole::Lawyer, UserRole::Lawyer).is_ok());
    }

    #[test]
    fn test_assert_has_role_mismatch() {
        assert!(matches!(
            assert_has_role(UserRole::Regular, UserRole::Notary),
            Err(IdentityError::InvalidRole)
        ));
    }

    #[test]
    fn test_calculate_vote_weight_zero_rating() {
        assert_eq!(calculate_vote_weight(0), 10000);
    }

    #[test]
    fn test_calculate_vote_weight_positive() {
        assert_eq!(calculate_vote_weight(500), 15000);
    }

    #[test]
    fn test_calculate_vote_weight_negative() {
        assert_eq!(calculate_vote_weight(-200), 8000);
    }

    #[test]
    fn test_calculate_vote_weight_floor() {
        assert_eq!(calculate_vote_weight(-2000), 1000);
    }

    #[test]
    fn test_assert_not_regular_passes_for_notary() {
        assert!(assert_not_regular(UserRole::Notary).is_ok());
    }

    #[test]
    fn test_assert_not_regular_fails_for_regular() {
        assert!(matches!(
            assert_not_regular(UserRole::Regular),
            Err(IdentityError::AlreadyRegular)
        ));
    }

    #[test]
    fn test_role_change_valid_passes() {
        assert!(assert_role_change_valid(UserRole::Notary, UserRole::Lawyer).is_ok());
    }

    #[test]
    fn test_role_change_valid_rejects_regular_target() {
        assert!(matches!(
            assert_role_change_valid(UserRole::Notary, UserRole::Regular),
            Err(IdentityError::UseRevokeForRegular)
        ));
    }

    #[test]
    fn test_role_change_valid_rejects_same_role() {
        assert!(matches!(
            assert_role_change_valid(UserRole::Notary, UserRole::Notary),
            Err(IdentityError::RoleUnchanged)
        ));
    }

    #[test]
    fn test_requires_reputation_appraiser() {
        assert!(UserRole::Appraiser.requires_reputation());
        assert!(UserRole::Lawyer.requires_reputation());
        assert!(UserRole::Notary.requires_reputation());
        assert!(UserRole::Admin.requires_reputation());
    }

    #[test]
    fn test_requires_reputation_false_for_basic_roles() {
        assert!(!UserRole::Regular.requires_reputation());
        assert!(!UserRole::Verifier.requires_reputation());
    }
}
