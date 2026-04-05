use anchor_lang::prelude::*;

pub const ASSET_ATTRIBUTE_SEED: &[u8] = b"asset_attr";
pub const MAX_ATTRIBUTE_KEY_LEN: usize = 32;
pub const MAX_ATTRIBUTE_VALUE_LEN: usize = 256;

#[account]
pub struct AssetAttribute {
    pub version: u8,
    pub asset_id: [u8; 32],
    pub key: [u8; MAX_ATTRIBUTE_KEY_LEN],
    pub key_len: u8,
    pub value: [u8; MAX_ATTRIBUTE_VALUE_LEN],
    pub value_len: u8,
    pub value_type: AttributeType,
    pub created_at: i64,
    pub bump: u8,
}

impl AssetAttribute {
    pub const SPACE: usize = 8 + 1 + 32 + MAX_ATTRIBUTE_KEY_LEN + 1 + MAX_ATTRIBUTE_VALUE_LEN + 1 + 1 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum AttributeType {
    String = 0,
    Number = 1,
    Url = 2,
    Coordinates = 3,
    Hash = 4,
    Document = 5,
}
