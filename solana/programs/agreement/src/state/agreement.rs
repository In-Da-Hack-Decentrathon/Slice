use anchor_lang::prelude::*;

pub const AGREEMENT_SEED: &[u8] = b"agreement";

#[account]
pub struct Agreement {
    pub version: u8,
    pub agreement_id: [u8; 32],
    pub agreement_type: AgreementType,
    pub party_a: Pubkey,
    pub party_b: Option<Pubkey>,

    // Asset side (NFT/SFT — optional per deal type)
    pub asset_a: Option<[u8; 32]>,
    pub asset_b: Option<[u8; 32]>,

    // Coin side (SOL/SPL-token — optional per deal type)
    pub payment_a: PaymentInfo,
    pub payment_b: PaymentInfo,

    pub expiration_time: i64,
    pub status: AgreementStatus,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,
}

impl Agreement {
    // 8 disc + 1 + 32 + 1 + 32 + 33 + 33 + 33
    //   + PaymentInfo(41) * 2 + 8 + 1 + 8 + 8 + 1
    pub const SPACE: usize = 8 + 1 + 32 + 1 + 32 + 33 + 33 + 33 + 41 + 41 + 8 + 1 + 8 + 8 + 1;

    pub fn is_expired(&self, current_timestamp: i64) -> bool {
        current_timestamp > self.expiration_time
    }

    pub fn is_proposed(&self) -> bool {
        self.status == AgreementStatus::Proposed
    }

    pub fn is_accepted(&self) -> bool {
        self.status == AgreementStatus::AcceptedAndLocked
    }

    pub fn is_finalized(&self) -> bool {
        matches!(
            self.status,
            AgreementStatus::Executed | AgreementStatus::ExpiredReverted
        )
    }

    pub fn has_asset_a(&self) -> bool {
        self.asset_a.is_some()
    }

    pub fn has_payment_a(&self) -> bool {
        self.payment_a.amount > 0
    }

    pub fn has_asset_b(&self) -> bool {
        self.asset_b.is_some()
    }

    pub fn has_payment_b(&self) -> bool {
        self.payment_b.amount > 0
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub struct PaymentInfo {
    pub amount: u64,
    pub mint: Option<Pubkey>,
}

impl Default for PaymentInfo {
    fn default() -> Self {
        Self {
            amount: 0,
            mint: None,
        }
    }
}

impl PaymentInfo {
    pub const SPACE: usize = 8 + 33;

    pub fn is_sol(&self) -> bool {
        self.amount > 0 && self.mint.is_none()
    }

    pub fn is_spl(&self) -> bool {
        self.amount > 0 && self.mint.is_some()
    }

    pub fn is_empty(&self) -> bool {
        self.amount == 0
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum AgreementType {
    DirectTransfer = 0,
    Barter = 1,
    TemporaryExchange = 2,
    Sale = 3,
    BarterWithSurcharge = 4,
    Gift = 5,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum AgreementStatus {
    Proposed = 0,
    AcceptedAndLocked = 1,
    Executed = 2,
    ExpiredReverted = 3,
}
