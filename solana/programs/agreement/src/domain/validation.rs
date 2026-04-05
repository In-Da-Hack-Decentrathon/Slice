use crate::error::AgreementError;
use crate::state::agreement::{AgreementStatus, AgreementType, PaymentInfo};

pub fn validate_expiration_in_future(
    expiration: i64,
    current_time: i64,
) -> Result<(), AgreementError> {
    if expiration <= current_time {
        return Err(AgreementError::ExpirationInPast);
    }
    Ok(())
}

pub fn validate_agreement_type_consistency(
    agreement_type: AgreementType,
    asset_a: Option<[u8; 32]>,
    asset_b: Option<[u8; 32]>,
    payment_a: &PaymentInfo,
    payment_b: &PaymentInfo,
) -> Result<(), AgreementError> {
    match agreement_type {
        AgreementType::DirectTransfer => {
            validate_has_asset_a(asset_a)?;
            validate_no_asset_b(asset_b)?;
            validate_no_payment(payment_a, payment_b)?;
        }
        AgreementType::Barter => {
            validate_has_asset_a(asset_a)?;
            validate_has_asset_b(asset_b)?;
            validate_no_payment(payment_a, payment_b)?;
        }
        AgreementType::TemporaryExchange => {
            validate_has_asset_a(asset_a)?;
            validate_has_asset_b(asset_b)?;
        }
        AgreementType::Sale => {
            validate_has_asset_a(asset_a)?;
            validate_no_asset_b_for_sale(asset_b)?;
            validate_sale_payment(payment_b)?;
        }
        AgreementType::BarterWithSurcharge => {
            validate_has_asset_a(asset_a)?;
            validate_has_asset_b(asset_b)?;
            validate_surcharge_payment(payment_a, payment_b)?;
        }
        AgreementType::Gift => {
            validate_has_asset_a(asset_a)?;
            validate_gift_no_obligations(asset_b, payment_a, payment_b)?;
        }
    }
    Ok(())
}

fn validate_has_asset_a(asset_a: Option<[u8; 32]>) -> Result<(), AgreementError> {
    if asset_a.is_none() {
        return Err(AgreementError::EmptyOffer);
    }
    Ok(())
}

fn validate_has_asset_b(asset_b: Option<[u8; 32]>) -> Result<(), AgreementError> {
    if asset_b.is_none() {
        return Err(AgreementError::BarterRequiresAssetB);
    }
    Ok(())
}

fn validate_no_asset_b(asset_b: Option<[u8; 32]>) -> Result<(), AgreementError> {
    if asset_b.is_some() {
        return Err(AgreementError::DirectTransferNoAssetB);
    }
    Ok(())
}

fn validate_no_asset_b_for_sale(
    asset_b: Option<[u8; 32]>,
) -> Result<(), AgreementError> {
    if asset_b.is_some() {
        return Err(AgreementError::SaleNoAssetB);
    }
    Ok(())
}

fn validate_no_payment(
    payment_a: &PaymentInfo,
    payment_b: &PaymentInfo,
) -> Result<(), AgreementError> {
    if !payment_a.is_empty() || !payment_b.is_empty() {
        return Err(AgreementError::ZeroPaymentAmount);
    }
    Ok(())
}

fn validate_sale_payment(
    payment_b: &PaymentInfo,
) -> Result<(), AgreementError> {
    if payment_b.is_empty() {
        return Err(AgreementError::SaleRequiresPayment);
    }
    Ok(())
}

fn validate_surcharge_payment(
    payment_a: &PaymentInfo,
    payment_b: &PaymentInfo,
) -> Result<(), AgreementError> {
    if payment_a.is_empty() && payment_b.is_empty() {
        return Err(AgreementError::SurchargeRequiresAssetAndPayment);
    }
    Ok(())
}

fn validate_gift_no_obligations(
    asset_b: Option<[u8; 32]>,
    payment_a: &PaymentInfo,
    payment_b: &PaymentInfo,
) -> Result<(), AgreementError> {
    if asset_b.is_some() || !payment_a.is_empty() || !payment_b.is_empty() {
        return Err(AgreementError::GiftNoCounterpartyObligation);
    }
    Ok(())
}

pub fn assert_agreement_proposed(
    status: AgreementStatus,
) -> Result<(), AgreementError> {
    if status != AgreementStatus::Proposed {
        return Err(AgreementError::InvalidAgreementStatus);
    }
    Ok(())
}

pub fn assert_agreement_accepted(
    status: AgreementStatus,
) -> Result<(), AgreementError> {
    if status != AgreementStatus::AcceptedAndLocked {
        return Err(AgreementError::InvalidAgreementStatus);
    }
    Ok(())
}

pub fn is_expired(expiration_time: i64, current_time: i64) -> bool {
    current_time > expiration_time
}

#[cfg(test)]
mod tests {
    use super::*;

    fn empty_payment() -> PaymentInfo {
        PaymentInfo::default()
    }

    fn sol_payment(amount: u64) -> PaymentInfo {
        PaymentInfo { amount, mint: None }
    }

    fn spl_payment(amount: u64) -> PaymentInfo {
        PaymentInfo {
            amount,
            mint: Some(anchor_lang::prelude::Pubkey::default()),
        }
    }

    // --- Expiration ---

    #[test]
    fn test_validate_expiration_in_future_valid() {
        assert!(validate_expiration_in_future(200, 100).is_ok());
    }

    #[test]
    fn test_validate_expiration_in_future_past() {
        assert!(matches!(
            validate_expiration_in_future(50, 100),
            Err(AgreementError::ExpirationInPast)
        ));
    }

    #[test]
    fn test_validate_expiration_in_future_equal() {
        assert!(matches!(
            validate_expiration_in_future(100, 100),
            Err(AgreementError::ExpirationInPast)
        ));
    }

    // --- DirectTransfer: asset_a only, no asset_b, no payments ---

    #[test]
    fn test_direct_transfer_valid() {
        assert!(validate_agreement_type_consistency(
            AgreementType::DirectTransfer,
            Some([1u8; 32]),
            None,
            &empty_payment(),
            &empty_payment(),
        )
        .is_ok());
    }

    #[test]
    fn test_direct_transfer_rejects_asset_b() {
        assert!(validate_agreement_type_consistency(
            AgreementType::DirectTransfer,
            Some([1u8; 32]),
            Some([2u8; 32]),
            &empty_payment(),
            &empty_payment(),
        )
        .is_err());
    }

    // --- Sale: asset_a for payment_b ---

    #[test]
    fn test_sale_sol_valid() {
        assert!(validate_agreement_type_consistency(
            AgreementType::Sale,
            Some([1u8; 32]),
            None,
            &empty_payment(),
            &sol_payment(1_000_000_000),
        )
        .is_ok());
    }

    #[test]
    fn test_sale_spl_valid() {
        assert!(validate_agreement_type_consistency(
            AgreementType::Sale,
            Some([1u8; 32]),
            None,
            &empty_payment(),
            &spl_payment(150_000),
        )
        .is_ok());
    }

    #[test]
    fn test_sale_requires_payment() {
        assert!(matches!(
            validate_agreement_type_consistency(
                AgreementType::Sale,
                Some([1u8; 32]),
                None,
                &empty_payment(),
                &empty_payment(),
            ),
            Err(AgreementError::SaleRequiresPayment)
        ));
    }

    #[test]
    fn test_sale_rejects_asset_b() {
        assert!(matches!(
            validate_agreement_type_consistency(
                AgreementType::Sale,
                Some([1u8; 32]),
                Some([2u8; 32]),
                &empty_payment(),
                &sol_payment(1_000),
            ),
            Err(AgreementError::SaleNoAssetB)
        ));
    }

    // --- Barter: asset_a <-> asset_b, no payments ---

    #[test]
    fn test_barter_valid() {
        assert!(validate_agreement_type_consistency(
            AgreementType::Barter,
            Some([1u8; 32]),
            Some([2u8; 32]),
            &empty_payment(),
            &empty_payment(),
        )
        .is_ok());
    }

    #[test]
    fn test_barter_requires_asset_b() {
        assert!(matches!(
            validate_agreement_type_consistency(
                AgreementType::Barter,
                Some([1u8; 32]),
                None,
                &empty_payment(),
                &empty_payment(),
            ),
            Err(AgreementError::BarterRequiresAssetB)
        ));
    }

    // --- BarterWithSurcharge: asset_a + asset_b + at least one payment ---

    #[test]
    fn test_barter_surcharge_payment_b() {
        assert!(validate_agreement_type_consistency(
            AgreementType::BarterWithSurcharge,
            Some([1u8; 32]),
            Some([2u8; 32]),
            &empty_payment(),
            &sol_payment(500_000),
        )
        .is_ok());
    }

    #[test]
    fn test_barter_surcharge_payment_a() {
        assert!(validate_agreement_type_consistency(
            AgreementType::BarterWithSurcharge,
            Some([1u8; 32]),
            Some([2u8; 32]),
            &spl_payment(1_000),
            &empty_payment(),
        )
        .is_ok());
    }

    #[test]
    fn test_barter_surcharge_requires_payment() {
        assert!(matches!(
            validate_agreement_type_consistency(
                AgreementType::BarterWithSurcharge,
                Some([1u8; 32]),
                Some([2u8; 32]),
                &empty_payment(),
                &empty_payment(),
            ),
            Err(AgreementError::SurchargeRequiresAssetAndPayment)
        ));
    }

    // --- Gift: asset_a only, nothing from PartyB ---

    #[test]
    fn test_gift_valid() {
        assert!(validate_agreement_type_consistency(
            AgreementType::Gift,
            Some([1u8; 32]),
            None,
            &empty_payment(),
            &empty_payment(),
        )
        .is_ok());
    }

    #[test]
    fn test_gift_rejects_asset_b() {
        assert!(validate_agreement_type_consistency(
            AgreementType::Gift,
            Some([1u8; 32]),
            Some([2u8; 32]),
            &empty_payment(),
            &empty_payment(),
        )
        .is_err());
    }

    #[test]
    fn test_gift_rejects_payment() {
        assert!(validate_agreement_type_consistency(
            AgreementType::Gift,
            Some([1u8; 32]),
            None,
            &empty_payment(),
            &sol_payment(100),
        )
        .is_err());
    }

    // --- TemporaryExchange ---

    #[test]
    fn test_temporary_exchange_valid() {
        assert!(validate_agreement_type_consistency(
            AgreementType::TemporaryExchange,
            Some([1u8; 32]),
            Some([2u8; 32]),
            &empty_payment(),
            &empty_payment(),
        )
        .is_ok());
    }

    // --- Status checks ---

    #[test]
    fn test_assert_agreement_proposed_passes() {
        assert!(assert_agreement_proposed(AgreementStatus::Proposed).is_ok());
    }

    #[test]
    fn test_assert_agreement_proposed_fails() {
        assert!(matches!(
            assert_agreement_proposed(AgreementStatus::AcceptedAndLocked),
            Err(AgreementError::InvalidAgreementStatus)
        ));
    }

    // --- Expiry helper ---

    #[test]
    fn test_is_expired_true() {
        assert!(is_expired(100, 200));
    }

    #[test]
    fn test_is_expired_false() {
        assert!(!is_expired(200, 100));
    }

    #[test]
    fn test_is_expired_exact_boundary() {
        assert!(!is_expired(100, 100));
    }

    // --- PaymentInfo ---

    #[test]
    fn test_payment_info_sol() {
        let p = sol_payment(1_000_000_000);
        assert!(p.is_sol());
        assert!(!p.is_spl());
        assert!(!p.is_empty());
    }

    #[test]
    fn test_payment_info_spl() {
        let p = spl_payment(150_000);
        assert!(!p.is_sol());
        assert!(p.is_spl());
        assert!(!p.is_empty());
    }

    #[test]
    fn test_payment_info_empty() {
        let p = empty_payment();
        assert!(!p.is_sol());
        assert!(!p.is_spl());
        assert!(p.is_empty());
    }
}
