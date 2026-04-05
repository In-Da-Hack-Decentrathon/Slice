/**
 * Quick test: upload helloworld.txt to Irys devnet.
 * Run: bun run scripts/irys-test-upload.ts
 *
 * Uses the Oracle keypair from ORACLE_KEY_PATH for signing.
 * Irys devnet files < 100 KiB are free.
 */
import { Uploader } from "@irys/upload";
import { Solana } from "@irys/upload-solana";
import { readFileSync } from "fs";
import { resolve } from "path";

async function main() {
  // Load Oracle keypair (same one used for on-chain operations)
  const keyPath = process.env.ORACLE_KEY_PATH ?? "~/.config/solana/id.json";
  const resolvedPath = keyPath.replace("~", process.env.HOME ?? "");
  const secretKey = JSON.parse(readFileSync(resolvedPath, "utf-8"));

  console.log("Connecting to Irys devnet...");

  const irys = await Uploader(Solana).withWallet(secretKey);
  // Point to devnet
  irys.api.config.url = new URL("https://devnet.irys.xyz");

  console.log("Irys address:", irys.address);

  // Check balance
  const balance = await irys.getBalance();
  console.log("Irys balance:", balance.toString(), "atomic units");

  // Create test file
  const testContent = "Hello World from Slide RWA Platform!\nThis is a test document stored on Irys (Arweave L1).\nTimestamp: " + new Date().toISOString();
  const testBuffer = Buffer.from(testContent, "utf-8");

  console.log(`\nUploading helloworld.txt (${testBuffer.length} bytes)...`);

  const receipt = await irys.upload(testBuffer, {
    tags: [
      { name: "Content-Type", value: "text/plain" },
      { name: "App-Name", value: "Slide-RWA" },
      { name: "App-Version", value: "0.1.0" },
      { name: "File-Name", value: "helloworld.txt" },
    ],
  });

  console.log("\n=== Upload successful ===");
  console.log("Transaction ID:", receipt.id);
  console.log("Size:", receipt.size ?? testBuffer.length, "bytes");
  console.log("Gateway URL:", `https://gateway.irys.xyz/${receipt.id}`);
  console.log("\nYou can view the file at the URL above.");
}

main().catch((err) => {
  console.error("Irys upload failed:", err);
  process.exit(1);
});
