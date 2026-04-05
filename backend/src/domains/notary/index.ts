import { NotaryService } from "./services/notary.service";
import { InMemoryNotaryRepository } from "./repositories/notary.repository.mock";
import { InMemoryLegalTaskRepository } from "./repositories/legal-task.repository.mock";
import { SolanaNotaryRepository } from "./repositories/notary.repository.solana";
import { SolanaLegalTaskRepository } from "./repositories/legal-task.repository.solana";

export { NotaryService } from "./services/notary.service";
export { notaryComplianceRoutes } from "./routes/notary-compliance.routes";

export type { INotaryRepository } from "./repositories/notary.repository";
export type { ILegalTaskRepository } from "./repositories/legal-task.repository";

export function createNotaryService(mode: string): {
  service: NotaryService;
  notaryRepo: import("./repositories/notary.repository").INotaryRepository;
  legalRepo: import("./repositories/legal-task.repository").ILegalTaskRepository;
} {
  const notaryRepo = mode === "live" ? new SolanaNotaryRepository() : new InMemoryNotaryRepository();
  const legalRepo = mode === "live" ? new SolanaLegalTaskRepository() : new InMemoryLegalTaskRepository();
  return { service: new NotaryService(notaryRepo, legalRepo), notaryRepo, legalRepo };
}
