use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;

pub use instructions::*;

declare_id!("AXFHheQf3zTJpkaPn9VbisZGi5qrMnZSvMDUhFHo8gxr");

#[program]
pub mod execution {
    use super::*;
    use crate::domain::validation::{assert_accepted, assert_expired, assert_not_finalized};
    use crate::error::ExecutionError;
    use agreement::state::agreement::AgreementStatus;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn execute_agreement(ctx: Context<ExecuteAgreement>) -> Result<()> {
        let agr = &ctx.accounts.agreement;

        assert_not_finalized(agr.is_finalized())
            .map_err(|_| error!(ExecutionError::AlreadyFinalized))?;
        assert_accepted(agr.is_accepted())
            .map_err(|_| error!(ExecutionError::NotAccepted))?;

        let caller = ctx.accounts.caller.key();
        require!(
            caller == agr.party_a || agr.party_b.map_or(false, |b| b == caller),
            ExecutionError::NotAccepted
        );

        let agr = &mut ctx.accounts.agreement;
        agr.status = AgreementStatus::Executed;
        agr.updated_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    pub fn resolve_expired(ctx: Context<ResolveExpired>) -> Result<()> {
        let agr = &ctx.accounts.agreement;
        let now = Clock::get()?.unix_timestamp;

        assert_not_finalized(agr.is_finalized())
            .map_err(|_| error!(ExecutionError::AlreadyFinalized))?;
        assert_accepted(agr.is_accepted())
            .map_err(|_| error!(ExecutionError::NotAccepted))?;
        assert_expired(agr.expiration_time, now)
            .map_err(|_| error!(ExecutionError::NotExpired))?;

        let agr = &mut ctx.accounts.agreement;
        agr.status = AgreementStatus::ExpiredReverted;
        agr.updated_at = now;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
