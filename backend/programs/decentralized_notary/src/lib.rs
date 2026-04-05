use anchor_lang::prelude::*;
use anchor_lang::Discriminator;
use anchor_lang::solana_program::{
    program::invoke_signed,
    system_instruction,
};

declare_id!("4BUQP2VN4gf5Bb1cZkYBgNbsUjkJ6RBZmPGnMAxHat5m");

/// 90 days of inactivity → notary becomes `Inactive` (liveness).
pub const SECONDS_90_DAYS: i64 = 90 * 24 * 3600;
/// After inactive, recovery may claim after 180 days since last activity.
pub const SECONDS_180_DAYS: i64 = 180 * 24 * 3600;
/// Votes required to onboard a new notary from a proposal.
pub const CONFIRM_THRESHOLD: u8 = 3;
/// Genesis notaries (minimum quorum bootstrap).
pub const GENESIS_NOTARY_COUNT: usize = 10;

#[program]
pub mod decentralized_notary {
    use super::*;

    pub fn initialize_system(ctx: Context<InitializeSystem>, args: InitializeSystemArgs) -> Result<()> {
        require!(
            args.genesis_owners.iter().all(|k| *k != Pubkey::default()),
            ErrorCode::InvalidPubkey
        );
        let clock = Clock::get()?;
        let gs = &mut ctx.accounts.global_state;
        gs.total_active_notaries = GENESIS_NOTARY_COUNT as u32;
        gs.emergency_mode = false;
        gs.admin_dao_pubkey = args.admin_dao;
        gs.next_notary_id = GENESIS_NOTARY_COUNT as u32;
        gs.bump = ctx.bumps.global_state;

        init_notary(
            &mut ctx.accounts.notary_0,
            0,
            args.genesis_owners[0],
            args.genesis_recovery[0],
            clock.unix_timestamp,
            ctx.bumps.notary_0,
        )?;
        init_notary(
            &mut ctx.accounts.notary_1,
            1,
            args.genesis_owners[1],
            args.genesis_recovery[1],
            clock.unix_timestamp,
            ctx.bumps.notary_1,
        )?;
        init_notary(
            &mut ctx.accounts.notary_2,
            2,
            args.genesis_owners[2],
            args.genesis_recovery[2],
            clock.unix_timestamp,
            ctx.bumps.notary_2,
        )?;
        init_notary(
            &mut ctx.accounts.notary_3,
            3,
            args.genesis_owners[3],
            args.genesis_recovery[3],
            clock.unix_timestamp,
            ctx.bumps.notary_3,
        )?;
        init_notary(
            &mut ctx.accounts.notary_4,
            4,
            args.genesis_owners[4],
            args.genesis_recovery[4],
            clock.unix_timestamp,
            ctx.bumps.notary_4,
        )?;
        init_notary(
            &mut ctx.accounts.notary_5,
            5,
            args.genesis_owners[5],
            args.genesis_recovery[5],
            clock.unix_timestamp,
            ctx.bumps.notary_5,
        )?;
        init_notary(
            &mut ctx.accounts.notary_6,
            6,
            args.genesis_owners[6],
            args.genesis_recovery[6],
            clock.unix_timestamp,
            ctx.bumps.notary_6,
        )?;
        init_notary(
            &mut ctx.accounts.notary_7,
            7,
            args.genesis_owners[7],
            args.genesis_recovery[7],
            clock.unix_timestamp,
            ctx.bumps.notary_7,
        )?;
        init_notary(
            &mut ctx.accounts.notary_8,
            8,
            args.genesis_owners[8],
            args.genesis_recovery[8],
            clock.unix_timestamp,
            ctx.bumps.notary_8,
        )?;
        init_notary(
            &mut ctx.accounts.notary_9,
            9,
            args.genesis_owners[9],
            args.genesis_recovery[9],
            clock.unix_timestamp,
            ctx.bumps.notary_9,
        )?;
        Ok(())
    }

    pub fn propose_notary(ctx: Context<ProposeNotary>, candidate: Pubkey) -> Result<()> {
        require!(candidate != Pubkey::default(), ErrorCode::InvalidPubkey);
        let global = &ctx.accounts.global_state;
        require!(!global.emergency_mode, ErrorCode::EmergencyMode);

        let clock = Clock::get()?;
        ctx.accounts.proposer_notary.last_active_timestamp = clock.unix_timestamp;

        let p = &mut ctx.accounts.proposal;
        p.candidate_pubkey = candidate;
        p.initiator_pubkey = ctx.accounts.proposer.key();
        p.confirmations = 0;
        p.voter_count = 0;
        p.voters = [Pubkey::default(); 32];
        p.bump = ctx.bumps.proposal;
        Ok(())
    }

    pub fn confirm_notary(ctx: Context<ConfirmNotary>) -> Result<()> {
        let global = &mut ctx.accounts.global_state;
        require!(!global.emergency_mode, ErrorCode::EmergencyMode);

        let proposal = &mut ctx.accounts.proposal;
        require!(
            proposal.confirmations < CONFIRM_THRESHOLD,
            ErrorCode::ProposalAlreadyFinalized
        );

        let voter_key = ctx.accounts.voter.key();
        require!(
            ctx.accounts.voter_notary.owner_pubkey == voter_key,
            ErrorCode::Unauthorized
        );
        require!(
            ctx.accounts.voter_notary.status == NotaryStatus::Active,
            ErrorCode::NotaryInactive
        );

        for i in 0..proposal.voter_count as usize {
            require!(proposal.voters[i] != voter_key, ErrorCode::AlreadyVoted);
        }
        require!(
            (proposal.voter_count as usize) < proposal.voters.len(),
            ErrorCode::VoterListFull
        );

        let clock = Clock::get()?;
        ctx.accounts.voter_notary.last_active_timestamp = clock.unix_timestamp;

        proposal.voters[proposal.voter_count as usize] = voter_key;
        proposal.voter_count = proposal
            .voter_count
            .checked_add(1)
            .ok_or(ErrorCode::Overflow)?;
        proposal.confirmations = proposal
            .confirmations
            .checked_add(1)
            .ok_or(ErrorCode::Overflow)?;

        let id = global.next_notary_id;
        let (expected_pda, bump) =
            Pubkey::find_program_address(&[b"notary", &id.to_le_bytes()], ctx.program_id);
        require!(
            ctx.accounts.new_notary.key() == expected_pda,
            ErrorCode::InvalidNotaryPda
        );
        require!(
            ctx.accounts.new_notary.data_is_empty(),
            ErrorCode::NewNotaryAlreadyExists
        );

        if proposal.confirmations >= CONFIRM_THRESHOLD {
            let space = 8 + NotaryAccount::INIT_SPACE;
            let lamports = Rent::get()?.minimum_balance(space);
            let seeds: &[&[u8]] = &[b"notary", &id.to_le_bytes(), &[bump]];
            invoke_signed(
                &system_instruction::create_account(
                    &ctx.accounts.voter.key(),
                    &ctx.accounts.new_notary.key(),
                    lamports,
                    space as u64,
                    ctx.program_id,
                ),
                &[
                    ctx.accounts.voter.to_account_info(),
                    ctx.accounts.new_notary.to_account_info(),
                    ctx.accounts.system_program.to_account_info(),
                ],
                &[seeds],
            )?;

            let mut data = ctx.accounts.new_notary.try_borrow_mut_data()?;
            let disc = NotaryAccount::DISCRIMINATOR;
            data[..8].copy_from_slice(&disc);
            let na = NotaryAccount {
                notary_id: id,
                owner_pubkey: proposal.candidate_pubkey,
                recovery_pubkey: proposal.candidate_pubkey,
                status: NotaryStatus::Active,
                last_active_timestamp: clock.unix_timestamp,
                bump,
            };
            na.try_serialize(&mut &mut data[8..])?;

            global.next_notary_id = global
                .next_notary_id
                .checked_add(1)
                .ok_or(ErrorCode::Overflow)?;
            global.total_active_notaries = global
                .total_active_notaries
                .checked_add(1)
                .ok_or(ErrorCode::Overflow)?;
        }

        Ok(())
    }

    pub fn ping_heartbeat(ctx: Context<PingHeartbeat>) -> Result<()> {
        require!(
            !ctx.accounts.global_state.emergency_mode,
            ErrorCode::EmergencyMode
        );
        require!(
            ctx.accounts.notary.owner_pubkey == ctx.accounts.owner.key(),
            ErrorCode::Unauthorized
        );
        require!(
            ctx.accounts.notary.status == NotaryStatus::Active,
            ErrorCode::NotaryInactive
        );
        ctx.accounts.notary.last_active_timestamp = Clock::get()?.unix_timestamp;
        Ok(())
    }

    pub fn check_and_update_status(ctx: Context<CheckAndUpdateStatus>) -> Result<()> {
        let clock = Clock::get()?;
        let notary = &mut ctx.accounts.notary;
        let global = &mut ctx.accounts.global_state;

        if notary.status == NotaryStatus::Active {
            let elapsed = clock
                .unix_timestamp
                .checked_sub(notary.last_active_timestamp)
                .ok_or(ErrorCode::Overflow)?;
            if elapsed > SECONDS_90_DAYS {
                notary.status = NotaryStatus::Inactive;
                global.total_active_notaries = global
                    .total_active_notaries
                    .checked_sub(1)
                    .ok_or(ErrorCode::Overflow)?;
            }
        }
        Ok(())
    }

    pub fn claim_recovery(ctx: Context<ClaimRecovery>, new_owner: Pubkey) -> Result<()> {
        require!(new_owner != Pubkey::default(), ErrorCode::InvalidPubkey);
        let clock = Clock::get()?;
        let notary = &mut ctx.accounts.notary;
        let global = &mut ctx.accounts.global_state;

        require!(notary.status == NotaryStatus::Inactive, ErrorCode::NotaryStillActive);
        let elapsed = clock
            .unix_timestamp
            .checked_sub(notary.last_active_timestamp)
            .ok_or(ErrorCode::Overflow)?;
        require!(elapsed > SECONDS_180_DAYS, ErrorCode::RecoveryTooSoon);

        notary.owner_pubkey = new_owner;
        notary.status = NotaryStatus::Active;
        notary.last_active_timestamp = clock.unix_timestamp;
        global.total_active_notaries = global
            .total_active_notaries
            .checked_add(1)
            .ok_or(ErrorCode::Overflow)?;
        Ok(())
    }

    pub fn trigger_emergency_dao(ctx: Context<TriggerEmergency>) -> Result<()> {
        let g = &mut ctx.accounts.global_state;
        require!(g.total_active_notaries < 3, ErrorCode::QuorumHealthy);
        g.emergency_mode = true;
        Ok(())
    }

    /// Only [`GlobalState::admin_dao_pubkey`] may clear emergency (governance hook; full re-bootstrap is a follow-up).
    pub fn dao_clear_emergency(ctx: Context<DaoClearEmergency>) -> Result<()> {
        require!(
            ctx.accounts.global_state.emergency_mode,
            ErrorCode::NotInEmergency
        );
        ctx.accounts.global_state.emergency_mode = false;
        Ok(())
    }
}

fn init_notary(
    acc: &mut Account<NotaryAccount>,
    id: u32,
    owner: Pubkey,
    recovery: Pubkey,
    ts: i64,
    bump: u8,
) -> Result<()> {
    acc.notary_id = id;
    acc.owner_pubkey = owner;
    acc.recovery_pubkey = recovery;
    acc.status = NotaryStatus::Active;
    acc.last_active_timestamp = ts;
    acc.bump = bump;
    Ok(())
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy)]
pub struct InitializeSystemArgs {
    pub genesis_owners: [Pubkey; 10],
    pub genesis_recovery: [Pubkey; 10],
    pub admin_dao: Pubkey,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum NotaryStatus {
    Active,
    Inactive,
}

#[account]
#[derive(InitSpace)]
pub struct GlobalState {
    pub total_active_notaries: u32,
    pub emergency_mode: bool,
    pub admin_dao_pubkey: Pubkey,
    pub next_notary_id: u32,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct NotaryAccount {
    pub notary_id: u32,
    pub owner_pubkey: Pubkey,
    pub recovery_pubkey: Pubkey,
    pub status: NotaryStatus,
    pub last_active_timestamp: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct ProposalAccount {
    pub candidate_pubkey: Pubkey,
    pub initiator_pubkey: Pubkey,
    pub confirmations: u8,
    pub voter_count: u8,
    pub voters: [Pubkey; 32],
    pub bump: u8,
}

#[derive(Accounts)]
pub struct InitializeSystem<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + GlobalState::INIT_SPACE,
        seeds = [b"global_state"],
        bump
    )]
    pub global_state: Account<'info, GlobalState>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[0, 0, 0, 0]],
        bump
    )]
    pub notary_0: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[1, 0, 0, 0]],
        bump
    )]
    pub notary_1: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[2, 0, 0, 0]],
        bump
    )]
    pub notary_2: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[3, 0, 0, 0]],
        bump
    )]
    pub notary_3: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[4, 0, 0, 0]],
        bump
    )]
    pub notary_4: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[5, 0, 0, 0]],
        bump
    )]
    pub notary_5: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[6, 0, 0, 0]],
        bump
    )]
    pub notary_6: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[7, 0, 0, 0]],
        bump
    )]
    pub notary_7: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[8, 0, 0, 0]],
        bump
    )]
    pub notary_8: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = authority,
        space = 8 + NotaryAccount::INIT_SPACE,
        seeds = [b"notary", &[9, 0, 0, 0]],
        bump
    )]
    pub notary_9: Account<'info, NotaryAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(candidate: Pubkey)]
pub struct ProposeNotary<'info> {
    #[account(mut)]
    pub proposer: Signer<'info>,
    #[account(
        seeds = [b"global_state"],
        bump = global_state.bump
    )]
    pub global_state: Account<'info, GlobalState>,
    #[account(
        mut,
        seeds = [b"notary", proposer_notary.notary_id.to_le_bytes().as_ref()],
        bump = proposer_notary.bump,
        constraint = proposer_notary.owner_pubkey == proposer.key() @ ErrorCode::Unauthorized,
        constraint = proposer_notary.status == NotaryStatus::Active @ ErrorCode::NotaryInactive,
    )]
    pub proposer_notary: Account<'info, NotaryAccount>,
    #[account(
        init,
        payer = proposer,
        space = 8 + ProposalAccount::INIT_SPACE,
        seeds = [b"proposal", candidate.as_ref(), proposer.key().as_ref()],
        bump
    )]
    pub proposal: Account<'info, ProposalAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ConfirmNotary<'info> {
    #[account(mut)]
    pub voter: Signer<'info>,
    #[account(
        mut,
        seeds = [b"notary", voter_notary.notary_id.to_le_bytes().as_ref()],
        bump = voter_notary.bump,
        constraint = voter_notary.owner_pubkey == voter.key() @ ErrorCode::Unauthorized,
        constraint = voter_notary.status == NotaryStatus::Active @ ErrorCode::NotaryInactive,
    )]
    pub voter_notary: Account<'info, NotaryAccount>,
    #[account(mut, seeds = [b"global_state"], bump = global_state.bump)]
    pub global_state: Account<'info, GlobalState>,
    #[account(
        mut,
        seeds = [
            b"proposal",
            proposal.candidate_pubkey.as_ref(),
            proposal.initiator_pubkey.as_ref(),
        ],
        bump = proposal.bump,
    )]
    pub proposal: Account<'info, ProposalAccount>,
    /// CHECK: PDA for `global_state.next_notary_id` — created via CPI when the proposal reaches quorum.
    #[account(mut)]
    pub new_notary: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct PingHeartbeat<'info> {
    #[account(
        mut,
        seeds = [b"notary", notary.notary_id.to_le_bytes().as_ref()],
        bump = notary.bump,
        constraint = notary.owner_pubkey == owner.key() @ ErrorCode::Unauthorized,
        constraint = notary.status == NotaryStatus::Active @ ErrorCode::NotaryInactive,
    )]
    pub notary: Account<'info, NotaryAccount>,
    pub owner: Signer<'info>,
    #[account(seeds = [b"global_state"], bump = global_state.bump)]
    pub global_state: Account<'info, GlobalState>,
}

#[derive(Accounts)]
pub struct CheckAndUpdateStatus<'info> {
    #[account(mut, seeds = [b"global_state"], bump = global_state.bump)]
    pub global_state: Account<'info, GlobalState>,
    #[account(
        mut,
        seeds = [b"notary", notary.notary_id.to_le_bytes().as_ref()],
        bump = notary.bump,
    )]
    pub notary: Account<'info, NotaryAccount>,
}

#[derive(Accounts)]
#[instruction(new_owner: Pubkey)]
pub struct ClaimRecovery<'info> {
    pub recovery: Signer<'info>,
    #[account(mut, seeds = [b"global_state"], bump = global_state.bump)]
    pub global_state: Account<'info, GlobalState>,
    #[account(
        mut,
        seeds = [b"notary", notary.notary_id.to_le_bytes().as_ref()],
        bump = notary.bump,
        constraint = notary.recovery_pubkey == recovery.key() @ ErrorCode::UnauthorizedRecovery,
    )]
    pub notary: Account<'info, NotaryAccount>,
}

#[derive(Accounts)]
pub struct TriggerEmergency<'info> {
    #[account(mut, seeds = [b"global_state"], bump = global_state.bump)]
    pub global_state: Account<'info, GlobalState>,
}

#[derive(Accounts)]
pub struct DaoClearEmergency<'info> {
    pub admin: Signer<'info>,
    #[account(
        mut,
        seeds = [b"global_state"],
        bump = global_state.bump,
        constraint = admin.key() == global_state.admin_dao_pubkey @ ErrorCode::UnauthorizedDao,
    )]
    pub global_state: Account<'info, GlobalState>,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Invalid pubkey")]
    InvalidPubkey,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Notary is not active")]
    NotaryInactive,
    #[msg("Emergency mode is active; normal notary operations are paused")]
    EmergencyMode,
    #[msg("This voter already voted on the proposal")]
    AlreadyVoted,
    #[msg("Proposal voter list is full")]
    VoterListFull,
    #[msg("Proposal already finalized")]
    ProposalAlreadyFinalized,
    #[msg("New notary PDA does not match expected address")]
    InvalidNotaryPda,
    #[msg("New notary account already exists")]
    NewNotaryAlreadyExists,
    #[msg("Arithmetic overflow")]
    Overflow,
    #[msg("Quorum is healthy (>= 3 active notaries); emergency not triggered")]
    QuorumHealthy,
    #[msg("Only recovery authority may call this")]
    UnauthorizedRecovery,
    #[msg("Notary must be inactive for recovery")]
    NotaryStillActive,
    #[msg("180 days have not passed since last activity")]
    RecoveryTooSoon,
    #[msg("Only admin DAO may perform this action")]
    UnauthorizedDao,
    #[msg("System is not in emergency mode")]
    NotInEmergency,
}
