/**
 * One-time Solana setup: initialize IdentityConfig + DiamondConfig PDAs on devnet.
 * Run: bun run scripts/setup-solana.ts
 */
import { PublicKey } from "@solana/web3.js";
import { getIdentityProgram, getRouterProgram } from "../src/config/programs";
import { getOracleKeypair } from "../src/config/oracle";
import { getIdentityConfigPDA, getDiamondConfigPDA } from "../src/shared/pda";
import { config } from "../src/config";

async function main() {
  const oracle = getOracleKeypair();
  console.log("Oracle:", oracle.publicKey.toBase58());
  console.log("Cluster:", config.solanaRpcUrl);
  console.log();

  // --- 1. Initialize Identity Config ---
  const identityProgram = getIdentityProgram();
  const [identityConfigPDA] = getIdentityConfigPDA();
  console.log("IdentityConfig PDA:", identityConfigPDA.toBase58());

  try {
    await identityProgram.account.identityConfig.fetch(identityConfigPDA);
    console.log("  ✓ Already initialized");
  } catch {
    console.log("  Initializing...");
    const tx = await identityProgram.methods
      .initializeConfig(oracle.publicKey)
      .accountsPartial({
        config: identityConfigPDA,
        authority: oracle.publicKey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([oracle])
      .rpc();
    console.log("  ✓ Initialized, tx:", tx);
  }

  // --- 2. Initialize Diamond Config ---
  const routerProgram = getRouterProgram();
  const [diamondConfigPDA] = getDiamondConfigPDA();
  console.log("\nDiamondConfig PDA:", diamondConfigPDA.toBase58());

  try {
    await routerProgram.account.diamondConfig.fetch(diamondConfigPDA);
    console.log("  ✓ Already initialized");
  } catch {
    console.log("  Initializing...");
    const tx = await (routerProgram.methods as any)
      .initializeDiamond(
        oracle.publicKey,                                        // trusted_oracle
        new PublicKey(config.programs.identity),                  // identity_program
        new PublicKey(config.programs.assetRegistry),             // asset_registry_program
        new PublicKey(config.programs.validation),                // validation_program
        new PublicKey(config.programs.agreement),                 // agreement_program
        new PublicKey(config.programs.execution),                 // execution_program
        new PublicKey(config.programs.appraisal),                 // appraisal_program
        new PublicKey(config.programs.vault),                     // vault_program
        new PublicKey(config.programs.auction),                   // auction_program
        new PublicKey(config.programs.complianceOnChain),         // compliance_program
        new PublicKey(config.programs.market),                    // market_program
        true,                                                     // is_devnet
        oracle.publicKey,                                        // mock_operator (Option<Pubkey>)
      )
      .accountsPartial({
        config: diamondConfigPDA,
        authority: oracle.publicKey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([oracle])
      .rpc();
    console.log("  ✓ Initialized, tx:", tx);
  }

  console.log("\n--- Setup complete ---");
  console.log("Programs:");
  console.log("  identity:       ", config.programs.identity);
  console.log("  asset_registry: ", config.programs.assetRegistry);
  console.log("  validation:     ", config.programs.validation);
  console.log("  agreement:      ", config.programs.agreement);
  console.log("  execution:      ", config.programs.execution);
  console.log("  router:         ", config.programs.router);
}

main().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
