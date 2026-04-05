use anchor_lang::prelude::*;

#[error_code]
pub enum AuctionError {
    #[msg("Campaign is not open for investment")]
    CampaignNotOpen,

    #[msg("Campaign has not ended yet")]
    CampaignNotEnded,

    #[msg("Campaign already settled")]
    CampaignAlreadySettled,

    #[msg("Investment amount is zero")]
    ZeroInvestment,

    #[msg("Minimum holders not met")]
    MinHoldersNotMet,

    #[msg("Buyout is not in Proposed status")]
    BuyoutNotProposed,

    #[msg("Vote deadline has not been reached")]
    VoteDeadlineNotReached,

    #[msg("Vote deadline has passed")]
    VoteDeadlinePassed,

    #[msg("Voter has already voted")]
    AlreadyVoted,

    #[msg("Quorum not reached")]
    QuorumNotReached,

    #[msg("Buyout was not accepted")]
    BuyoutNotAccepted,

    #[msg("Payout already claimed")]
    PayoutAlreadyClaimed,

    #[msg("Not the campaign creator")]
    NotCampaignCreator,

    #[msg("Not the buyout proposer")]
    NotBuyoutProposer,

    #[msg("Campaign end time must be in the future")]
    EndTimeInPast,

    #[msg("Investor deposit already refunded")]
    AlreadyRefunded,

    #[msg("Campaign is not in a refundable state")]
    NotRefundable,

    #[msg("Offer per token is zero")]
    ZeroOffer,

    #[msg("Caller is not a party to this deal")]
    Unauthorized,
}
