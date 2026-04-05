use anchor_lang::prelude::*;

#[error_code]
pub enum AppraisalError {
    #[msg("User does not have appraiser role")]
    NotAppraiser,

    #[msg("Round is not in commit phase")]
    RoundNotInCommitPhase,

    #[msg("Round is not in reveal phase")]
    RoundNotInRevealPhase,

    #[msg("Commit deadline has passed")]
    CommitDeadlinePassed,

    #[msg("Reveal deadline has not been reached")]
    RevealDeadlineNotReached,

    #[msg("Reveal deadline has passed")]
    RevealDeadlinePassed,

    #[msg("Revealed values do not match commitment hash")]
    InvalidRevealHash,

    #[msg("Stake amount below minimum required")]
    InsufficientStake,

    #[msg("Appraiser already committed for this round")]
    AlreadyCommitted,

    #[msg("Appraiser already revealed")]
    AlreadyRevealed,

    #[msg("Not enough reveals to finalize")]
    NotEnoughReveals,

    #[msg("Asset is not in PendingEvaluation status")]
    AssetNotPendingEvaluation,

    #[msg("Round already finalized")]
    RoundAlreadyFinalized,

    #[msg("Required appraisals exceeds maximum")]
    TooManyAppraisers,

    #[msg("Commit deadline must be in the future")]
    DeadlineInPast,
}
