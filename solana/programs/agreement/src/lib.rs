use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;
pub use state::agreement::{AgreementType, PaymentInfo};

declare_id!("8ig4EgecyogWmQDreFhL1oSy1K1xMqsoezmcwyNYdCxJ");

#[program]
pub mod agreement {
    use super::*;
    use crate::domain::validation::{
        assert_agreement_accepted, assert_agreement_proposed, is_expired,
        validate_agreement_type_consistency, validate_expiration_in_future,
    };
    use crate::error::AgreementError;
    use crate::state::agreement::{AgreementStatus, AgreementType, PaymentInfo};

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn create_agreement(
        ctx: Context<CreateAgreement>,
        agreement_id: [u8; 32],
        agreement_type: AgreementType,
        party_b: Option<Pubkey>,
        asset_a: Option<[u8; 32]>,
        asset_b: Option<[u8; 32]>,
        payment_a: PaymentInfo,
        payment_b: PaymentInfo,
        expiration_time: i64,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;

        validate_expiration_in_future(expiration_time, now)
            .map_err(|_| error!(AgreementError::ExpirationInPast))?;
        validate_agreement_type_consistency(
            agreement_type,
            asset_a,
            asset_b,
            &payment_a,
            &payment_b,
        )
        .map_err(|e| match e {
            AgreementError::BarterRequiresAssetB => error!(AgreementError::BarterRequiresAssetB),
            AgreementError::DirectTransferNoAssetB => {
                error!(AgreementError::DirectTransferNoAssetB)
            }
            AgreementError::SaleRequiresPayment => error!(AgreementError::SaleRequiresPayment),
            AgreementError::SaleNoAssetB => error!(AgreementError::SaleNoAssetB),
            AgreementError::GiftNoCounterpartyObligation => {
                error!(AgreementError::GiftNoCounterpartyObligation)
            }
            AgreementError::SurchargeRequiresAssetAndPayment => {
                error!(AgreementError::SurchargeRequiresAssetAndPayment)
            }
            AgreementError::EmptyOffer => error!(AgreementError::EmptyOffer),
            _ => error!(AgreementError::EmptyOffer),
        })?;

        let agr = &mut ctx.accounts.agreement;
        agr.version = 1;
        agr.agreement_id = agreement_id;
        agr.agreement_type = agreement_type;
        agr.party_a = ctx.accounts.party_a.key();
        agr.party_b = party_b;
        agr.asset_a = asset_a;
        agr.asset_b = asset_b;
        agr.payment_a = payment_a;
        agr.payment_b = payment_b;
        agr.expiration_time = expiration_time;
        agr.status = AgreementStatus::Proposed;
        agr.created_at = now;
        agr.updated_at = now;
        agr.bump = ctx.bumps.agreement;

        if payment_a.is_sol() {
            anchor_lang::system_program::transfer(
                CpiContext::new(
                    ctx.accounts.system_program.to_account_info(),
                    anchor_lang::system_program::Transfer {
                        from: ctx.accounts.party_a.to_account_info(),
                        to: ctx.accounts.agreement.to_account_info(),
                    },
                ),
                payment_a.amount,
            )?;
        }

        Ok(())
    }

    pub fn accept_agreement(ctx: Context<AcceptAgreement>) -> Result<()> {
        let agr = &ctx.accounts.agreement;
        assert_agreement_proposed(agr.status)
            .map_err(|_| error!(AgreementError::InvalidAgreementStatus))?;

        if let Some(expected_b) = agr.party_b {
            require!(
                ctx.accounts.party_b.key() == expected_b,
                AgreementError::UnauthorizedAccept
            );
        }

        if agr.payment_b.is_sol() {
            anchor_lang::system_program::transfer(
                CpiContext::new(
                    ctx.accounts.system_program.to_account_info(),
                    anchor_lang::system_program::Transfer {
                        from: ctx.accounts.party_b.to_account_info(),
                        to: ctx.accounts.agreement.to_account_info(),
                    },
                ),
                agr.payment_b.amount,
            )?;
        }

        let agr = &mut ctx.accounts.agreement;
        agr.party_b = Some(ctx.accounts.party_b.key());
        agr.status = AgreementStatus::AcceptedAndLocked;
        agr.updated_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    pub fn execute_agreement(ctx: Context<ExecuteAgreement>) -> Result<()> {
        let agr = &ctx.accounts.agreement;
        assert_agreement_accepted(agr.status)
            .map_err(|_| error!(AgreementError::InvalidAgreementStatus))?;

        let caller = ctx.accounts.caller.key();
        let party_b = agr.party_b.ok_or(error!(AgreementError::PartyBNotSpecified))?;
        require!(
            caller == agr.party_a || caller == party_b,
            AgreementError::UnauthorizedCancel
        );
        require!(
            ctx.accounts.party_b.key() == party_b,
            AgreementError::UnauthorizedAccept
        );

        let agr_info = ctx.accounts.agreement.to_account_info();

        if agr.payment_b.is_sol() {
            transfer_lamports(&agr_info, &ctx.accounts.party_a.to_account_info(), agr.payment_b.amount)?;
        }
        if agr.payment_a.is_sol() {
            transfer_lamports(&agr_info, &ctx.accounts.party_b.to_account_info(), agr.payment_a.amount)?;
        }

        let agr = &mut ctx.accounts.agreement;
        agr.status = AgreementStatus::Executed;
        agr.updated_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    pub fn resolve_expired(ctx: Context<ResolveExpired>) -> Result<()> {
        let agr = &ctx.accounts.agreement;
        let now = Clock::get()?.unix_timestamp;

        assert_agreement_accepted(agr.status)
            .map_err(|_| error!(AgreementError::InvalidAgreementStatus))?;
        require!(
            is_expired(agr.expiration_time, now),
            AgreementError::ExpirationInPast
        );

        let party_b = agr.party_b.ok_or(error!(AgreementError::PartyBNotSpecified))?;
        require!(
            ctx.accounts.party_b.key() == party_b,
            AgreementError::UnauthorizedAccept
        );

        let agr_info = ctx.accounts.agreement.to_account_info();

        if agr.payment_a.is_sol() {
            transfer_lamports(&agr_info, &ctx.accounts.party_a.to_account_info(), agr.payment_a.amount)?;
        }
        if agr.payment_b.is_sol() {
            transfer_lamports(&agr_info, &ctx.accounts.party_b.to_account_info(), agr.payment_b.amount)?;
        }

        let agr = &mut ctx.accounts.agreement;
        agr.status = AgreementStatus::ExpiredReverted;
        agr.updated_at = now;
        Ok(())
    }
}

fn transfer_lamports<'info>(
    from: &AccountInfo<'info>,
    to: &AccountInfo<'info>,
    amount: u64,
) -> Result<()> {
    let rent = Rent::get()?;
    let min_balance = rent.minimum_balance(from.data_len());
    let remaining = from
        .lamports()
        .checked_sub(amount)
        .ok_or(ProgramError::InsufficientFunds)?;
    if remaining < min_balance {
        return Err(ProgramError::InsufficientFunds.into());
    }

    **from.try_borrow_mut_lamports()? = remaining;
    **to.try_borrow_mut_lamports()? = to
        .lamports()
        .checked_add(amount)
        .ok_or(ProgramError::InvalidArgument)?;
    Ok(())
}

#[derive(Accounts)]
pub struct Initialize {}
