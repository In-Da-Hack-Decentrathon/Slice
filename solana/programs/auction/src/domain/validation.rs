use crate::error::AuctionError;
use crate::state::buyout_auction::BuyoutStatus;
use crate::state::funding_campaign::CampaignStatus;

pub fn assert_campaign_open(status: CampaignStatus) -> Result<(), AuctionError> {
    if status != CampaignStatus::Open {
        return Err(AuctionError::CampaignNotOpen);
    }
    Ok(())
}

pub fn assert_campaign_refundable(status: CampaignStatus) -> Result<(), AuctionError> {
    if status != CampaignStatus::Failed && status != CampaignStatus::Cancelled {
        return Err(AuctionError::NotRefundable);
    }
    Ok(())
}

pub fn assert_buyout_proposed(status: BuyoutStatus) -> Result<(), AuctionError> {
    if status != BuyoutStatus::Proposed {
        return Err(AuctionError::BuyoutNotProposed);
    }
    Ok(())
}

pub fn calculate_proportional_payout(
    token_balance: u64,
    total_supply: u64,
    total_offer: u64,
) -> u64 {
    if total_supply == 0 {
        return 0;
    }
    ((token_balance as u128)
        .saturating_mul(total_offer as u128)
        / total_supply as u128) as u64
}

pub fn check_quorum(
    accept_weighted: u64,
    reject_weighted: u64,
    quorum_bps: u16,
) -> bool {
    let total = accept_weighted.saturating_add(reject_weighted);
    if total == 0 {
        return false;
    }
    // accept / total > quorum_bps / 10000
    // => accept * 10000 > total * quorum_bps
    let lhs = (accept_weighted as u128).saturating_mul(10000);
    let rhs = (total as u128).saturating_mul(quorum_bps as u128);
    lhs > rhs
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assert_campaign_open_passes() {
        assert!(assert_campaign_open(CampaignStatus::Open).is_ok());
    }

    #[test]
    fn test_assert_campaign_open_fails() {
        assert!(matches!(
            assert_campaign_open(CampaignStatus::Funded),
            Err(AuctionError::CampaignNotOpen)
        ));
    }

    #[test]
    fn test_assert_campaign_refundable_failed() {
        assert!(assert_campaign_refundable(CampaignStatus::Failed).is_ok());
    }

    #[test]
    fn test_assert_campaign_refundable_cancelled() {
        assert!(assert_campaign_refundable(CampaignStatus::Cancelled).is_ok());
    }

    #[test]
    fn test_assert_campaign_refundable_rejects_open() {
        assert!(matches!(
            assert_campaign_refundable(CampaignStatus::Open),
            Err(AuctionError::NotRefundable)
        ));
    }

    #[test]
    fn test_calculate_proportional_payout() {
        // 1000 tokens out of 10000, offer = 100_000 USDC
        assert_eq!(calculate_proportional_payout(1000, 10000, 100_000), 10_000);
    }

    #[test]
    fn test_calculate_proportional_payout_zero_supply() {
        assert_eq!(calculate_proportional_payout(100, 0, 100_000), 0);
    }

    #[test]
    fn test_calculate_proportional_payout_full_supply() {
        assert_eq!(calculate_proportional_payout(10000, 10000, 100_000), 100_000);
    }

    #[test]
    fn test_check_quorum_passes() {
        // 7000 accept, 3000 reject, quorum 50% => 70% > 50%
        assert!(check_quorum(7000, 3000, 5000));
    }

    #[test]
    fn test_check_quorum_fails() {
        // 4000 accept, 6000 reject, quorum 50% => 40% < 50%
        assert!(!check_quorum(4000, 6000, 5000));
    }

    #[test]
    fn test_check_quorum_exact_boundary() {
        // 5000 accept, 5000 reject, quorum 50% => 50% is NOT > 50%
        assert!(!check_quorum(5000, 5000, 5000));
    }

    #[test]
    fn test_check_quorum_zero_votes() {
        assert!(!check_quorum(0, 0, 5000));
    }

    #[test]
    fn test_assert_buyout_proposed_passes() {
        assert!(assert_buyout_proposed(BuyoutStatus::Proposed).is_ok());
    }

    #[test]
    fn test_assert_buyout_proposed_fails() {
        assert!(matches!(
            assert_buyout_proposed(BuyoutStatus::Executed),
            Err(AuctionError::BuyoutNotProposed)
        ));
    }
}
