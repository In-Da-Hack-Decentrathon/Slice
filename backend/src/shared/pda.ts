import { PublicKey, SystemProgram } from "@solana/web3.js";
import { config } from "../config";

export const SYSTEM_PROGRAM_ID = SystemProgram.programId;

const IDENTITY_PROGRAM_ID = new PublicKey(config.programs.identity);
const ASSET_REGISTRY_PROGRAM_ID = new PublicKey(config.programs.assetRegistry);
const AGREEMENT_PROGRAM_ID = new PublicKey(config.programs.agreement);
const APPRAISAL_PROGRAM_ID = new PublicKey(config.programs.appraisal);
const VAULT_PROGRAM_ID = new PublicKey(config.programs.vault);
const AUCTION_PROGRAM_ID = new PublicKey(config.programs.auction);
const COMPLIANCE_PROGRAM_ID = new PublicKey(config.programs.complianceOnChain);
const MARKET_PROGRAM_ID = new PublicKey(config.programs.market);
const ROUTER_PROGRAM_ID = new PublicKey(config.programs.router);

export function getUserPDA(wallet: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("user"), wallet.toBuffer()],
    IDENTITY_PROGRAM_ID,
  );
}

export function getPublicKeyRecordPDA(
  publicKeyHash: Buffer,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("pubkey"), publicKeyHash],
    IDENTITY_PROGRAM_ID,
  );
}

export function getAssetPDA(assetId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("asset"), assetId],
    ASSET_REGISTRY_PROGRAM_ID,
  );
}

export function getAssetVerificationPDA(
  assetId: Buffer,
  index: number,
): [PublicKey, number] {
  const indexBuf = Buffer.alloc(1);
  indexBuf.writeUInt8(index);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("asset_ver"), assetId, indexBuf],
    ASSET_REGISTRY_PROGRAM_ID,
  );
}

export function getAgreementPDA(agreementId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("agreement"), agreementId],
    AGREEMENT_PROGRAM_ID,
  );
}

export function getKycAttestationPDA(
  provider: number,
  wallet: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("kyc"), Buffer.from([provider]), wallet.toBuffer()],
    IDENTITY_PROGRAM_ID,
  );
}

export function getAgreementVotePDA(
  agreementId: Buffer,
  voter: PublicKey,
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("agreement_vote"), agreementId, voter.toBuffer()],
    AGREEMENT_PROGRAM_ID,
  );
}

export function getIdentityConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("identity_config")],
    IDENTITY_PROGRAM_ID,
  );
}

export function getDiamondConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("diamond_config")],
    ROUTER_PROGRAM_ID,
  );
}

// --- Identity (new) ---

export function getUserReputationPDA(wallet: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("reputation"), wallet.toBuffer()],
    IDENTITY_PROGRAM_ID,
  );
}

// --- Appraisal ---

export function getAppraisalConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("appraisal_config")],
    APPRAISAL_PROGRAM_ID,
  );
}

export function getAppraisalRoundPDA(assetId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("appraisal_round"), assetId],
    APPRAISAL_PROGRAM_ID,
  );
}

export function getAppraisalCommitPDA(assetId: Buffer, appraiser: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("appraisal_commit"), assetId, appraiser.toBuffer()],
    APPRAISAL_PROGRAM_ID,
  );
}

// --- Vault ---

export function getVaultPDA(assetId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), assetId],
    VAULT_PROGRAM_ID,
  );
}

export function getFractionMintPDA(assetId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("fraction_mint"), assetId],
    VAULT_PROGRAM_ID,
  );
}

// --- Auction ---

export function getFundingCampaignPDA(assetId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("campaign"), assetId],
    AUCTION_PROGRAM_ID,
  );
}

export function getInvestorDepositPDA(assetId: Buffer, investor: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("deposit"), assetId, investor.toBuffer()],
    AUCTION_PROGRAM_ID,
  );
}

export function getBuyoutAuctionPDA(assetId: Buffer, buyoutId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("buyout"), assetId, buyoutId],
    AUCTION_PROGRAM_ID,
  );
}

export function getBuyoutVotePDA(assetId: Buffer, buyoutId: Buffer, voter: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("buyout_vote"), assetId, buyoutId, voter.toBuffer()],
    AUCTION_PROGRAM_ID,
  );
}

// --- Compliance (on-chain) ---

export function getFeeConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("fee_config")],
    COMPLIANCE_PROGRAM_ID,
  );
}

export function getNotaryRoundPDA(assetId: Buffer, roundType: number): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("notary_round"), assetId, Buffer.from([roundType])],
    COMPLIANCE_PROGRAM_ID,
  );
}

export function getNotaryVotePDA(assetId: Buffer, roundType: number, notary: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("notary_vote"), assetId, Buffer.from([roundType]), notary.toBuffer()],
    COMPLIANCE_PROGRAM_ID,
  );
}

export function getLegalTaskPDA(assetId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("legal_task"), assetId],
    COMPLIANCE_PROGRAM_ID,
  );
}

// --- Market ---

export function getMarketConfigPDA(fractionMint: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("market_config"), fractionMint.toBuffer()],
    MARKET_PROGRAM_ID,
  );
}

export function getSettlementBatchPDA(fractionMint: PublicKey, batchId: Buffer): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("settlement"), fractionMint.toBuffer(), batchId],
    MARKET_PROGRAM_ID,
  );
}
