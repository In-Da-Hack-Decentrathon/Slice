import { AppraisalService } from "./services/appraisal.service";
import { InMemoryAppraisalRepository } from "./repositories/appraisal.repository.mock";
import { SolanaAppraisalRepository } from "./repositories/appraisal.repository.solana";

export { AppraisalService } from "./services/appraisal.service";
export { appraisalRoutes } from "./routes/appraisal.routes";

export type { IAppraisalRepository } from "./repositories/appraisal.repository";

export function createAppraisalService(mode: string): {
  service: AppraisalService;
  appraisalRepo: import("./repositories/appraisal.repository").IAppraisalRepository;
} {
  const repo = mode === "live" ? new SolanaAppraisalRepository() : new InMemoryAppraisalRepository();
  return { service: new AppraisalService(repo), appraisalRepo: repo };
}
