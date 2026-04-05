import { seedMockData } from "./mock-data";
import { seedMockBlockchain } from "./mock-blockchain";
import { seedKazakhstanData } from "./seed-kazakhstan";

const seed = process.argv[2] ?? "all";

async function run() {
  switch (seed) {
    case "mock":
      await seedMockData();
      break;
    case "blockchain":
      await seedMockBlockchain();
      break;
    case "kz":
      await seedKazakhstanData();
      break;
    case "all":
      await seedMockData();
      await seedMockBlockchain();
      await seedKazakhstanData();
      break;
    default:
      console.error(`Unknown seed: ${seed}. Use: mock, blockchain, kz, or all`);
      process.exit(1);
  }

  process.exit(0);
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
