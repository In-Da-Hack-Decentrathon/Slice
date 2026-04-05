use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;

declare_id!("4rLXmheTf9CnG5Y4wwXVoP8YqYcZzDtxhaHsUHCcaDXT");

#[program]
pub mod appraisal {
    use super::*;
    use crate::domain::validation::{
        assert_round_commit_phase, compute_median, verify_commitment,
    };
    use crate::error::AppraisalError;
    use crate::state::appraisal_round::{AppraisalRoundStatus, MAX_APPRAISERS};
    use asset_registry::state::asset::AssetStatus;
    use identity::state::user::UserRole;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn initialize_appraisal_config(
        ctx: Context<InitializeAppraisalConfig>,
        min_stake_lamports: u64,
        outlier_threshold_bps: u16,
        slash_rate_bps: u16,
        reveal_window_seconds: i64,
    ) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.version = 1;
        config.authority = ctx.accounts.authority.key();
        config.min_stake_lamports = min_stake_lamports;
        config.outlier_threshold_bps = outlier_threshold_bps;
        config.slash_rate_bps = slash_rate_bps;
        config.reveal_window_seconds = reveal_window_seconds;
        config.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn start_appraisal_round(
        ctx: Context<StartAppraisalRound>,
        asset_id: [u8; 32],
        required_appraisals: u8,
        commit_deadline: i64,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(
            ctx.accounts.asset.status == AssetStatus::PendingEvaluation,
            AppraisalError::AssetNotPendingEvaluation
        );
        require!(
            required_appraisals <= MAX_APPRAISERS && required_appraisals > 0,
            AppraisalError::TooManyAppraisers
        );
        require!(commit_deadline > now, AppraisalError::DeadlineInPast);

        let reveal_deadline = commit_deadline
            .checked_add(ctx.accounts.config.reveal_window_seconds)
            .ok_or(error!(AppraisalError::DeadlineInPast))?;

        let round = &mut ctx.accounts.round;
        round.version = 1;
        round.asset_id = asset_id;
        round.status = AppraisalRoundStatus::CommitPhase;
        round.required_appraisals = required_appraisals;
        round.commit_count = 0;
        round.reveal_count = 0;
        round.commit_deadline = commit_deadline;
        round.reveal_deadline = reveal_deadline;
        round.median_price = 0;
        round.min_fraction_holders = 0;
        round.finalized_at = 0;
        round.bump = ctx.bumps.round;
        Ok(())
    }

    pub fn commit_appraisal(
        ctx: Context<CommitAppraisal>,
        asset_id: [u8; 32],
        commitment_hash: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let round = &ctx.accounts.round;
        assert_round_commit_phase(round.status)
            .map_err(|_| error!(AppraisalError::RoundNotInCommitPhase))?;
        require!(now <= round.commit_deadline, AppraisalError::CommitDeadlinePassed);
        require!(
            ctx.accounts.user.role == UserRole::Appraiser,
            AppraisalError::NotAppraiser
        );

        let min_stake = ctx.accounts.config.min_stake_lamports;
        let appraiser_lamports = ctx.accounts.appraiser.lamports();
        require!(appraiser_lamports >= min_stake, AppraisalError::InsufficientStake);

        // Transfer stake to commit PDA
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.appraiser.to_account_info(),
                    to: ctx.accounts.commit.to_account_info(),
                },
            ),
            min_stake,
        )?;

        let commit = &mut ctx.accounts.commit;
        commit.version = 1;
        commit.asset_id = asset_id;
        commit.appraiser = ctx.accounts.appraiser.key();
        commit.commitment_hash = commitment_hash;
        commit.stake_lamports = min_stake;
        commit.revealed_price = 0;
        commit.revealed_min_holders = 0;
        commit.is_revealed = false;
        commit.is_slashed = false;
        commit.committed_at = now;
        commit.revealed_at = 0;
        commit.bump = ctx.bumps.commit;

        let round = &mut ctx.accounts.round;
        round.commit_count = round.commit_count.saturating_add(1);
        Ok(())
    }

    pub fn reveal_appraisal(
        ctx: Context<RevealAppraisal>,
        _asset_id: [u8; 32],
        price: u64,
        min_holders: u8,
        salt: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let round = &ctx.accounts.round;

        // Auto-transition to reveal phase if commit deadline passed
        if round.status == AppraisalRoundStatus::CommitPhase && now > round.commit_deadline {
            ctx.accounts.round.status = AppraisalRoundStatus::RevealPhase;
        }

        let round = &ctx.accounts.round;
        require!(
            round.status == AppraisalRoundStatus::RevealPhase,
            AppraisalError::RoundNotInRevealPhase
        );
        require!(now <= round.reveal_deadline, AppraisalError::RevealDeadlinePassed);

        let commit = &ctx.accounts.commit;
        require!(!commit.is_revealed, AppraisalError::AlreadyRevealed);
        require!(
            verify_commitment(price, min_holders, &salt, &commit.commitment_hash),
            AppraisalError::InvalidRevealHash
        );

        let commit = &mut ctx.accounts.commit;
        commit.revealed_price = price;
        commit.revealed_min_holders = min_holders;
        commit.is_revealed = true;
        commit.revealed_at = now;

        let round = &mut ctx.accounts.round;
        round.reveal_count = round.reveal_count.saturating_add(1);
        Ok(())
    }

    pub fn finalize_appraisal(
        ctx: Context<FinalizeAppraisal>,
        _asset_id: [u8; 32],
        revealed_prices: Vec<u64>,
        revealed_min_holders: Vec<u8>,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let round = &ctx.accounts.round;

        require!(
            round.status != AppraisalRoundStatus::Finalized,
            AppraisalError::RoundAlreadyFinalized
        );
        require!(
            round.status == AppraisalRoundStatus::RevealPhase
                || (round.status == AppraisalRoundStatus::CommitPhase
                    && now > round.commit_deadline),
            AppraisalError::RoundNotInRevealPhase
        );
        require!(now > round.reveal_deadline, AppraisalError::RevealDeadlineNotReached);
        require!(
            !revealed_prices.is_empty(),
            AppraisalError::NotEnoughReveals
        );

        let mut prices = revealed_prices;
        let median_price = compute_median(&mut prices);

        let median_holders = if !revealed_min_holders.is_empty() {
            let mut holders: Vec<u64> = revealed_min_holders.iter().map(|h| *h as u64).collect();
            compute_median(&mut holders) as u8
        } else {
            1
        };

        let round = &mut ctx.accounts.round;
        round.median_price = median_price;
        round.min_fraction_holders = median_holders;
        round.status = AppraisalRoundStatus::Finalized;
        round.finalized_at = now;

        let asset = &mut ctx.accounts.asset;
        asset.minimum_price = median_price;
        asset.min_fraction_holders = median_holders;
        asset.status = AssetStatus::Evaluated;
        asset.updated_at = now;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
