use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum KycProvider {
    Sumsub = 0,
    BinanceKyc = 1,
    Civic = 2,
    Mock = 255,
}

impl KycProvider {
    pub fn from_u8(value: u8) -> Option<Self> {
        match value {
            0 => Some(Self::Sumsub),
            1 => Some(Self::BinanceKyc),
            2 => Some(Self::Civic),
            255 => Some(Self::Mock),
            _ => None,
        }
    }

    pub fn as_seed(&self) -> [u8; 1] {
        [*self as u8]
    }

    pub fn is_mock(&self) -> bool {
        matches!(self, Self::Mock)
    }
}
