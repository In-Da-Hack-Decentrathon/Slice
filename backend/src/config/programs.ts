import { Program, AnchorProvider } from "@coral-xyz/anchor";
import NodeWallet from "@coral-xyz/anchor/dist/cjs/nodewallet.js";
import { PublicKey } from "@solana/web3.js";
import { getConnection } from "./solana";
import { getOracleKeypair } from "./oracle";
import { config } from "./index";

import identityIdl from "../../target/idl/identity.json";
import assetRegistryIdl from "../../target/idl/asset_registry.json";
import validationIdl from "../../target/idl/validation.json";
import agreementIdl from "../../target/idl/agreement.json";
import executionIdl from "../../target/idl/execution.json";
import routerIdl from "../../target/idl/router.json";
import appraisalIdl from "../../target/idl/appraisal.json";
import vaultIdl from "../../target/idl/vault.json";
import auctionIdl from "../../target/idl/auction.json";
import complianceIdl from "../../target/idl/compliance.json";
import marketIdl from "../../target/idl/market.json";

import type { Identity } from "../../target/types/identity";
import type { AssetRegistry } from "../../target/types/asset_registry";
import type { Validation } from "../../target/types/validation";
import type { Agreement } from "../../target/types/agreement";
import type { Execution } from "../../target/types/execution";
import type { Router } from "../../target/types/router";
import type { Appraisal } from "../../target/types/appraisal";
import type { Vault } from "../../target/types/vault";
import type { Auction } from "../../target/types/auction";
import type { Compliance } from "../../target/types/compliance";
import type { Market } from "../../target/types/market";

let provider: AnchorProvider | null = null;

function getProvider(): AnchorProvider {
  if (provider) return provider;
  const connection = getConnection();
  const wallet = new NodeWallet(getOracleKeypair());
  provider = new AnchorProvider(connection, wallet, { commitment: "confirmed" });
  return provider;
}

let identityProgram: Program<Identity> | null = null;
let assetRegistryProgram: Program<AssetRegistry> | null = null;
let validationProgram: Program<Validation> | null = null;
let agreementProgram: Program<Agreement> | null = null;
let executionProgram: Program<Execution> | null = null;
let routerProgram: Program<Router> | null = null;
let appraisalProgram: Program<Appraisal> | null = null;
let vaultProgram: Program<Vault> | null = null;
let auctionProgram: Program<Auction> | null = null;
let complianceOnChainProgram: Program<Compliance> | null = null;
let marketProgram: Program<Market> | null = null;

export function getIdentityProgram(): Program<Identity> {
  if (!identityProgram) {
    identityProgram = new Program<Identity>(identityIdl as any, getProvider());
  }
  return identityProgram;
}

export function getAssetRegistryProgram(): Program<AssetRegistry> {
  if (!assetRegistryProgram) {
    assetRegistryProgram = new Program<AssetRegistry>(assetRegistryIdl as any, getProvider());
  }
  return assetRegistryProgram;
}

export function getValidationProgram(): Program<Validation> {
  if (!validationProgram) {
    validationProgram = new Program<Validation>(validationIdl as any, getProvider());
  }
  return validationProgram;
}

export function getAgreementProgram(): Program<Agreement> {
  if (!agreementProgram) {
    agreementProgram = new Program<Agreement>(agreementIdl as any, getProvider());
  }
  return agreementProgram;
}

export function getExecutionProgram(): Program<Execution> {
  if (!executionProgram) {
    executionProgram = new Program<Execution>(executionIdl as any, getProvider());
  }
  return executionProgram;
}

export function getRouterProgram(): Program<Router> {
  if (!routerProgram) {
    routerProgram = new Program<Router>(routerIdl as any, getProvider());
  }
  return routerProgram;
}

export function getAppraisalProgram(): Program<Appraisal> {
  if (!appraisalProgram) {
    appraisalProgram = new Program<Appraisal>(appraisalIdl as any, getProvider());
  }
  return appraisalProgram;
}

export function getVaultProgram(): Program<Vault> {
  if (!vaultProgram) {
    vaultProgram = new Program<Vault>(vaultIdl as any, getProvider());
  }
  return vaultProgram;
}

export function getAuctionProgram(): Program<Auction> {
  if (!auctionProgram) {
    auctionProgram = new Program<Auction>(auctionIdl as any, getProvider());
  }
  return auctionProgram;
}

export function getComplianceOnChainProgram(): Program<Compliance> {
  if (!complianceOnChainProgram) {
    complianceOnChainProgram = new Program<Compliance>(complianceIdl as any, getProvider());
  }
  return complianceOnChainProgram;
}

export function getMarketProgram(): Program<Market> {
  if (!marketProgram) {
    marketProgram = new Program<Market>(marketIdl as any, getProvider());
  }
  return marketProgram;
}
