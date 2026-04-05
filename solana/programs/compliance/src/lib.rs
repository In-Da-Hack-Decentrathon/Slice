use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;
pub use state::notary_round::NotaryRoundType;

declare_id!("7ggxMtoTYgPkFivePaJuj2XJE4yT7Ko5tTcGW1u55F2n");

#[program]
pub mod compliance {
    use super::*;
    use crate::domain::validation::{assert_not_finalized, check_notary_quorum};
    use crate::error::ComplianceError;
    use crate::state::legal_task::{LegalTaskStatus, LEGAL_DEADLINE_SECONDS};
    use asset_registry::state::asset::AssetStatus;
    use identity::state::user::UserRole;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn initialize_fee_config(
        ctx: Context<InitializeFeeConfig>,
        min_appraiser_fee: u64,
        min_lawyer_fee: u64,
        min_notary_fee_pool: u64,
        appraiser_pct_bps: u16,
        lawyer_pct_bps: u16,
        platform_pct_bps: u16,
        platform_treasury: Pubkey,
    ) -> Result<()> {
        let c = &mut ctx.accounts.config;
        c.version = 1;
        c.authority = ctx.accounts.authority.key();
        c.min_appraiser_fee = min_appraiser_fee;
        c.min_lawyer_fee = min_lawyer_fee;
        c.min_notary_fee_pool = min_notary_fee_pool;
        c.appraiser_pct_bps = appraiser_pct_bps;
        c.lawyer_pct_bps = lawyer_pct_bps;
        c.platform_pct_bps = platform_pct_bps;
        c.platform_treasury = platform_treasury;
        c.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn start_notary_round(
        ctx: Context<StartNotaryRound>,
        asset_id: [u8; 32],
        round_type: NotaryRoundType,
        required_votes: u8,
        quorum_bps: u16,
        deadline: i64,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(deadline > now, ComplianceError::DeadlineInPast);

        let r = &mut ctx.accounts.round;
        r.version = 1;
        r.asset_id = asset_id;
        r.round_type = round_type;
        r.required_votes = required_votes;
        r.approve_votes_weighted = 0;
        r.reject_votes_weighted = 0;
        r.vote_count = 0;
        r.quorum_bps = quorum_bps;
        r.is_finalized = false;
        r.deadline = deadline;
        r.finalized_at = 0;
        r.bump = ctx.bumps.round;
        Ok(())
    }

    pub fn cast_notary_vote(
        ctx: Context<CastNotaryVote>,
        asset_id: [u8; 32],
        round_type: NotaryRoundType,
        is_valid: bool,
        document_hash: Option<[u8; 32]>,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let round = &ctx.accounts.round;
        require!(!round.is_finalized, ComplianceError::RoundAlreadyFinalized);
        require!(now <= round.deadline, ComplianceError::RoundDeadlinePassed);
        require!(
            ctx.accounts.user.role == UserRole::Notary,
            ComplianceError::NotNotary
        );

        let opposite_type: u8 = match round_type {
            NotaryRoundType::PreCheck => 1,
            NotaryRoundType::PostCheck => 0,
        };
        let notary_key = ctx.accounts.notary.key();
        let (opposite_pda, _) = Pubkey::find_program_address(
            &[
                crate::state::notary_vote::NOTARY_VOTE_SEED,
                &asset_id,
                &[opposite_type],
                notary_key.as_ref(),
            ],
            ctx.program_id,
        );
        let opposite_info = ctx.remaining_accounts.iter().find(|a| a.key() == opposite_pda);
        if let Some(acc) = opposite_info {
            require!(
                acc.data_is_empty() || acc.owner == &anchor_lang::solana_program::system_program::ID,
                ComplianceError::NotaryPanelOverlap
            );
        }

        let weight = identity::domain::validation::calculate_vote_weight(
            ctx.accounts.reputation.rating_score,
        );

        let vote = &ctx.accounts.vote;
        let is_revote = vote.voted_at > 0;

        // If revoting, subtract old weight first
        if is_revote {
            let old_weight = vote.vote_weight;
            let round = &mut ctx.accounts.round;
            if vote.is_valid {
                round.approve_votes_weighted = round
                    .approve_votes_weighted
                    .saturating_sub(old_weight);
            } else {
                round.reject_votes_weighted = round
                    .reject_votes_weighted
                    .saturating_sub(old_weight);
            }
        } else {
            ctx.accounts.round.vote_count = ctx.accounts.round.vote_count.saturating_add(1);
        }

        // Record new vote
        let v = &mut ctx.accounts.vote;
        v.version = 1;
        v.asset_id = asset_id;
        v.round_type = ctx.accounts.round.round_type;
        v.notary = ctx.accounts.notary.key();
        v.is_valid = is_valid;
        v.vote_weight = weight;
        v.voted_at = now;
        v.document_hash = document_hash;
        if !is_revote {
            v.bump = ctx.bumps.vote;
        }

        // Add new weight
        let round = &mut ctx.accounts.round;
        if is_valid {
            round.approve_votes_weighted = round
                .approve_votes_weighted
                .saturating_add(weight);
        } else {
            round.reject_votes_weighted = round
                .reject_votes_weighted
                .saturating_add(weight);
        }

        Ok(())
    }

    pub fn finalize_notary_round(
        ctx: Context<FinalizeNotaryRound>,
        _asset_id: [u8; 32],
        round_type: NotaryRoundType,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let round = &ctx.accounts.round;
        assert_not_finalized(round.is_finalized)
            .map_err(|_| error!(ComplianceError::RoundAlreadyFinalized))?;
        require!(now > round.deadline, ComplianceError::RoundDeadlineNotReached);

        let approved = check_notary_quorum(
            round.approve_votes_weighted,
            round.reject_votes_weighted,
            round.quorum_bps,
        );

        if approved {
            let asset = &mut ctx.accounts.asset;
            let new_status = match round_type {
                NotaryRoundType::PreCheck => AssetStatus::Verified,
                NotaryRoundType::PostCheck => AssetStatus::Fractionalized,
            };
            asset.status = new_status;
            asset.updated_at = now;
        }

        let round = &mut ctx.accounts.round;
        round.is_finalized = true;
        round.finalized_at = now;
        Ok(())
    }

    pub fn create_legal_task(
        ctx: Context<CreateLegalTask>,
        asset_id: [u8; 32],
    ) -> Result<()> {
        let t = &mut ctx.accounts.task;
        t.version = 1;
        t.asset_id = asset_id;
        t.lawyer = None;
        t.claimed_at = 0;
        t.deadline = 0;
        t.spv_document_hash = None;
        t.status = LegalTaskStatus::Available;
        t.bump = ctx.bumps.task;
        Ok(())
    }

    pub fn claim_legal_task(
        ctx: Context<ClaimLegalTask>,
        _asset_id: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(
            ctx.accounts.user.role == UserRole::Lawyer,
            ComplianceError::NotLawyer
        );
        let task = &ctx.accounts.task;
        require!(
            task.status == LegalTaskStatus::Available,
            ComplianceError::TaskNotAvailable
        );

        let task = &mut ctx.accounts.task;
        task.lawyer = Some(ctx.accounts.lawyer.key());
        task.claimed_at = now;
        task.deadline = now.saturating_add(LEGAL_DEADLINE_SECONDS);
        task.status = LegalTaskStatus::Claimed;
        Ok(())
    }

    pub fn upload_legal_docs(
        ctx: Context<UploadLegalDocs>,
        _asset_id: [u8; 32],
        spv_document_hash: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let task = &ctx.accounts.task;
        require!(
            task.status == LegalTaskStatus::Claimed,
            ComplianceError::TaskNotClaimed
        );
        require!(
            task.lawyer == Some(ctx.accounts.lawyer.key()),
            ComplianceError::NotAssignedLawyer
        );
        require!(now <= task.deadline, ComplianceError::TaskDeadlineExpired);

        let task = &mut ctx.accounts.task;
        task.spv_document_hash = Some(spv_document_hash);
        task.status = LegalTaskStatus::Completed;

        let asset = &mut ctx.accounts.asset;
        asset.spv_document_hash = Some(spv_document_hash);
        asset.status = AssetStatus::LegallyBound;
        asset.updated_at = now;
        Ok(())
    }

    pub fn slash_and_requeue(
        ctx: Context<SlashAndRequeue>,
        _asset_id: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let task = &ctx.accounts.task;
        require!(
            task.status == LegalTaskStatus::Claimed,
            ComplianceError::TaskNotClaimed
        );
        require!(now > task.deadline, ComplianceError::TaskDeadlineNotExpired);

        let task = &mut ctx.accounts.task;
        task.lawyer = None;
        task.claimed_at = 0;
        task.deadline = 0;
        task.status = LegalTaskStatus::Available;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
