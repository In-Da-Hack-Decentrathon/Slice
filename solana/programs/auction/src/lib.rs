use anchor_lang::prelude::*;

pub mod domain;
pub mod error;
pub mod instructions;
pub mod state;

pub use instructions::*;

declare_id!("2QNKfqto6ZmAGXucB7adRyxKqGRapF9saUnzNqMPP3zP");

#[program]
pub mod auction {
    use super::*;
    use crate::domain::validation::{
        assert_buyout_proposed, assert_campaign_open, assert_campaign_refundable,
        check_quorum,
    };
    use crate::error::AuctionError;
    use crate::state::buyout_auction::BuyoutStatus;
    use crate::state::funding_campaign::CampaignStatus;

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }

    pub fn create_funding_campaign(
        ctx: Context<CreateFundingCampaign>,
        asset_id: [u8; 32],
        end_time: i64,
        payment_mint: Pubkey,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(end_time > now, AuctionError::EndTimeInPast);

        let vault = &ctx.accounts.vault;
        let c = &mut ctx.accounts.campaign;
        c.version = 1;
        c.asset_id = asset_id;
        c.vault = ctx.accounts.vault.key();
        c.fraction_mint = vault.fraction_mint;
        c.total_tokens = vault.total_supply;
        c.price_per_token = vault.token_price_lamports;
        c.min_holders = 0;
        c.payment_mint = payment_mint;
        c.total_raised = 0;
        c.investor_count = 0;
        c.start_time = now;
        c.end_time = end_time;
        c.status = CampaignStatus::Open;
        c.settled_at = 0;
        c.bump = ctx.bumps.campaign;
        Ok(())
    }

    pub fn invest(
        ctx: Context<Invest>,
        asset_id: [u8; 32],
        amount: u64,
    ) -> Result<()> {
        require!(amount > 0, AuctionError::ZeroInvestment);
        let now = Clock::get()?.unix_timestamp;
        let campaign = &ctx.accounts.campaign;
        assert_campaign_open(campaign.status)
            .map_err(|_| error!(AuctionError::CampaignNotOpen))?;
        require!(now <= campaign.end_time, AuctionError::CampaignNotOpen);

        // Transfer SOL/USDC to campaign PDA (escrow)
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.investor.to_account_info(),
                    to: ctx.accounts.campaign.to_account_info(),
                },
            ),
            amount,
        )?;

        let tokens_owed = if campaign.price_per_token > 0 {
            amount.checked_div(campaign.price_per_token).unwrap_or(0)
        } else {
            0
        };

        let dep = &mut ctx.accounts.deposit;
        dep.version = 1;
        dep.asset_id = asset_id;
        dep.investor = ctx.accounts.investor.key();
        dep.amount = amount;
        dep.tokens_owed = tokens_owed;
        dep.is_claimed = false;
        dep.is_refunded = false;
        dep.deposited_at = now;
        dep.bump = ctx.bumps.deposit;

        let campaign = &mut ctx.accounts.campaign;
        campaign.total_raised = campaign.total_raised.saturating_add(amount);
        campaign.investor_count = campaign.investor_count.saturating_add(1);
        Ok(())
    }

    pub fn close_funding(
        ctx: Context<CloseFunding>,
        _asset_id: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let campaign = &ctx.accounts.campaign;
        require!(now > campaign.end_time, AuctionError::CampaignNotEnded);
        require!(
            campaign.status == CampaignStatus::Open,
            AuctionError::CampaignAlreadySettled
        );

        let target = campaign.price_per_token.saturating_mul(campaign.total_tokens);
        let campaign = &mut ctx.accounts.campaign;
        if campaign.total_raised >= target && campaign.investor_count >= campaign.min_holders as u16
        {
            campaign.status = CampaignStatus::Funded;
        } else {
            campaign.status = CampaignStatus::Failed;
        }
        campaign.settled_at = now;
        Ok(())
    }

    pub fn refund_investor(
        ctx: Context<RefundInvestor>,
        _asset_id: [u8; 32],
    ) -> Result<()> {
        let campaign = &ctx.accounts.campaign;
        assert_campaign_refundable(campaign.status)
            .map_err(|_| error!(AuctionError::NotRefundable))?;

        let dep = &ctx.accounts.deposit;
        require!(!dep.is_refunded, AuctionError::AlreadyRefunded);
        require!(
            ctx.accounts.investor.key() == dep.investor,
            AuctionError::Unauthorized
        );

        let amount = dep.amount;
        let campaign_info = ctx.accounts.campaign.to_account_info();
        let investor_info = ctx.accounts.investor.to_account_info();

        let rent = Rent::get()?;
        let min_balance = rent.minimum_balance(campaign_info.data_len());
        let remaining = campaign_info
            .lamports()
            .checked_sub(amount)
            .ok_or(ProgramError::InsufficientFunds)?;
        if remaining < min_balance {
            return Err(ProgramError::InsufficientFunds.into());
        }

        **campaign_info.try_borrow_mut_lamports()? = remaining;
        **investor_info.try_borrow_mut_lamports()? = investor_info
            .lamports()
            .checked_add(amount)
            .ok_or(ProgramError::InvalidArgument)?;

        ctx.accounts.deposit.is_refunded = true;
        Ok(())
    }

    pub fn propose_buyout(
        ctx: Context<ProposeBuyout>,
        asset_id: [u8; 32],
        buyout_id: [u8; 32],
        offer_per_token: u64,
        vote_deadline: i64,
        quorum_bps: u16,
        payment_mint: Pubkey,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(offer_per_token > 0, AuctionError::ZeroOffer);
        require!(vote_deadline > now, AuctionError::EndTimeInPast);

        let vault = &ctx.accounts.vault;
        let total_offer = (offer_per_token as u128)
            .saturating_mul(vault.total_supply as u128);
        let total_offer = u64::try_from(total_offer).unwrap_or(u64::MAX);

        // Lock deposit in buyout PDA
        anchor_lang::system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.proposer.to_account_info(),
                    to: ctx.accounts.buyout.to_account_info(),
                },
            ),
            total_offer,
        )?;

        let b = &mut ctx.accounts.buyout;
        b.version = 1;
        b.asset_id = asset_id;
        b.buyout_id = buyout_id;
        b.proposer = ctx.accounts.proposer.key();
        b.offer_per_token = offer_per_token;
        b.total_offer = total_offer;
        b.deposit = total_offer;
        b.payment_mint = payment_mint;
        b.vote_deadline = vote_deadline;
        b.accept_votes_weighted = 0;
        b.reject_votes_weighted = 0;
        b.quorum_bps = quorum_bps;
        b.status = BuyoutStatus::Proposed;
        b.created_at = now;
        b.bump = ctx.bumps.buyout;
        Ok(())
    }

    pub fn vote_buyout(
        ctx: Context<VoteBuyout>,
        _asset_id: [u8; 32],
        _buyout_id: [u8; 32],
        approve: bool,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let buyout = &ctx.accounts.buyout;
        assert_buyout_proposed(buyout.status)
            .map_err(|_| error!(AuctionError::BuyoutNotProposed))?;
        require!(now <= buyout.vote_deadline, AuctionError::VoteDeadlinePassed);

        let token_balance = ctx.accounts.voter_token_account.amount;
        require!(token_balance > 0, AuctionError::ZeroOffer);

        let v = &mut ctx.accounts.vote;
        v.version = 1;
        v.buyout_id = buyout.buyout_id;
        v.voter = ctx.accounts.voter.key();
        v.token_weight = token_balance;
        v.vote_weight = token_balance;
        v.approve = approve;
        v.voted_at = now;
        v.bump = ctx.bumps.vote;

        let buyout = &mut ctx.accounts.buyout;
        if approve {
            buyout.accept_votes_weighted = buyout
                .accept_votes_weighted
                .saturating_add(token_balance);
        } else {
            buyout.reject_votes_weighted = buyout
                .reject_votes_weighted
                .saturating_add(token_balance);
        }
        Ok(())
    }

    pub fn finalize_buyout(
        ctx: Context<FinalizeBuyout>,
        _asset_id: [u8; 32],
        _buyout_id: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let buyout = &ctx.accounts.buyout;
        assert_buyout_proposed(buyout.status)
            .map_err(|_| error!(AuctionError::BuyoutNotProposed))?;
        require!(
            now > buyout.vote_deadline,
            AuctionError::VoteDeadlineNotReached
        );

        let accepted = check_quorum(
            buyout.accept_votes_weighted,
            buyout.reject_votes_weighted,
            buyout.quorum_bps,
        );

        let buyout = &mut ctx.accounts.buyout;
        if accepted {
            buyout.status = BuyoutStatus::Accepted;
        } else {
            let deposit = buyout.deposit;
            buyout.status = BuyoutStatus::Rejected;

            if deposit > 0 {
                let buyout_info = ctx.accounts.buyout.to_account_info();
                let proposer_info = ctx.accounts.proposer.to_account_info();
                let rent = Rent::get()?;
                let min_bal = rent.minimum_balance(buyout_info.data_len());
                let available = buyout_info
                    .lamports()
                    .saturating_sub(min_bal);
                let refund = deposit.min(available);
                if refund > 0 {
                    **buyout_info.try_borrow_mut_lamports()? = buyout_info
                        .lamports()
                        .checked_sub(refund)
                        .ok_or(ProgramError::InsufficientFunds)?;
                    **proposer_info.try_borrow_mut_lamports()? = proposer_info
                        .lamports()
                        .checked_add(refund)
                        .ok_or(ProgramError::InvalidArgument)?;
                }
            }
        }
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
