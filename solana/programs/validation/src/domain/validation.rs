use anchor_lang::prelude::AccountInfo;

use crate::error::ValidationError;

pub fn assert_key_active(is_active: bool) -> Result<(), ValidationError> {
    if !is_active {
        return Err(ValidationError::PublicKeyInactive);
    }
    Ok(())
}

pub fn assert_threshold_not_reached(
    count: u8,
    threshold: u8,
) -> Result<(), ValidationError> {
    if count >= threshold {
        return Err(ValidationError::ThresholdReached);
    }
    Ok(())
}

pub fn assert_owner_matches(
    key_owner: &[u8; 32],
    expected_owner: &[u8; 32],
) -> Result<(), ValidationError> {
    if key_owner != expected_owner {
        return Err(ValidationError::OwnerMismatch);
    }
    Ok(())
}

use anchor_lang::solana_program::ed25519_program;
use anchor_lang::solana_program::sysvar::instructions as ix_sysvar;

#[derive(Clone)]
pub struct VerifyAssetParams {
    pub asset_id: [u8; 32],
    pub public_key: [u8; 32],
    pub signature: [u8; 64],
}

pub fn verify_ed25519_signature(
    instructions_sysvar: &AccountInfo,
    public_key: &[u8; 32],
    asset_id: &[u8; 32],
    signature: &[u8; 64],
) -> Result<(), ValidationError> {
    let current_ix_index =
        ix_sysvar::load_current_index_checked(instructions_sysvar)
            .map_err(|_| ValidationError::InvalidSignature)?;

    if current_ix_index == 0 {
        return Err(ValidationError::InvalidSignature);
    }

    let ed25519_ix = ix_sysvar::load_instruction_at_checked(
        (current_ix_index - 1) as usize,
        instructions_sysvar,
    )
    .map_err(|_| ValidationError::InvalidSignature)?;

    if ed25519_ix.program_id != ed25519_program::ID {
        return Err(ValidationError::InvalidSignature);
    }

    let ix_data = &ed25519_ix.data;
    if ix_data.len() < 2 {
        return Err(ValidationError::InvalidSignature);
    }

    let num_signatures = ix_data[0] as usize;
    if num_signatures == 0 {
        return Err(ValidationError::InvalidSignature);
    }

    // Ed25519 instruction data layout per signature (after 2-byte header):
    // [2..4]   signature_offset
    // [4..6]   signature_instruction_index
    // [6..8]   public_key_offset
    // [8..10]  public_key_instruction_index
    // [10..12] message_data_offset
    // [12..14] message_data_size
    // [14..16] message_instruction_index
    // Then the actual data: signature (64) + pubkey (32) + message

    if ix_data.len() < 16 + 64 + 32 + 32 {
        return Err(ValidationError::InvalidSignature);
    }

    let sig_offset = u16::from_le_bytes([ix_data[2], ix_data[3]]) as usize;
    let pk_offset = u16::from_le_bytes([ix_data[6], ix_data[7]]) as usize;
    let msg_offset = u16::from_le_bytes([ix_data[10], ix_data[11]]) as usize;
    let msg_size = u16::from_le_bytes([ix_data[12], ix_data[13]]) as usize;

    if sig_offset + 64 > ix_data.len()
        || pk_offset + 32 > ix_data.len()
        || msg_offset + msg_size > ix_data.len()
    {
        return Err(ValidationError::InvalidSignature);
    }

    let ix_sig = &ix_data[sig_offset..sig_offset + 64];
    let ix_pk = &ix_data[pk_offset..pk_offset + 32];
    let ix_msg = &ix_data[msg_offset..msg_offset + msg_size];

    if ix_pk != public_key.as_slice() {
        return Err(ValidationError::InvalidSignature);
    }
    if ix_sig != signature.as_slice() {
        return Err(ValidationError::InvalidSignature);
    }
    if msg_size != 32 || ix_msg != asset_id.as_slice() {
        return Err(ValidationError::InvalidSignature);
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assert_key_active_passes() {
        assert!(assert_key_active(true).is_ok());
    }

    #[test]
    fn test_assert_key_active_fails() {
        assert!(matches!(
            assert_key_active(false),
            Err(ValidationError::PublicKeyInactive)
        ));
    }

    #[test]
    fn test_assert_threshold_not_reached_passes() {
        assert!(assert_threshold_not_reached(0, 3).is_ok());
        assert!(assert_threshold_not_reached(2, 3).is_ok());
    }

    #[test]
    fn test_assert_threshold_not_reached_fails() {
        assert!(matches!(
            assert_threshold_not_reached(3, 3),
            Err(ValidationError::ThresholdReached)
        ));
    }

    #[test]
    fn test_assert_owner_matches_passes() {
        let owner = [1u8; 32];
        assert!(assert_owner_matches(&owner, &owner).is_ok());
    }

    #[test]
    fn test_assert_owner_matches_fails() {
        let owner_a = [1u8; 32];
        let owner_b = [2u8; 32];
        assert!(matches!(
            assert_owner_matches(&owner_a, &owner_b),
            Err(ValidationError::OwnerMismatch)
        ));
    }
}
