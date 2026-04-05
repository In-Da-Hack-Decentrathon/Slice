use anchor_lang::prelude::*;

#[error_code]
pub enum ComplianceError {
    #[msg("User does not have notary role")]
    NotNotary,

    #[msg("User does not have lawyer role")]
    NotLawyer,

    #[msg("Notary round already finalized")]
    RoundAlreadyFinalized,

    #[msg("Notary round deadline has passed")]
    RoundDeadlinePassed,

    #[msg("Notary round deadline not reached")]
    RoundDeadlineNotReached,

    #[msg("Quorum not reached")]
    QuorumNotReached,

    #[msg("Notary voted in PreCheck — cannot vote in PostCheck for same asset")]
    NotaryPanelOverlap,

    #[msg("Legal task is not available")]
    TaskNotAvailable,

    #[msg("Legal task is not claimed")]
    TaskNotClaimed,

    #[msg("Legal task deadline has not expired")]
    TaskDeadlineNotExpired,

    #[msg("Legal task deadline has expired")]
    TaskDeadlineExpired,

    #[msg("Caller is not the assigned lawyer")]
    NotAssignedLawyer,

    #[msg("Invalid asset status for this operation")]
    InvalidAssetStatus,

    #[msg("Settlement already executed")]
    AlreadySettled,

    #[msg("Deadline must be in the future")]
    DeadlineInPast,
}
