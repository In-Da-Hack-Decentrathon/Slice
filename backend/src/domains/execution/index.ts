import { ExecutionService } from "./services/execution.service";
import type { IAgreementRepository } from "../agreement/repositories/agreement.repository";
import type { IAssetRepository } from "../asset/repositories/asset.repository";

export { ExecutionService } from "./services/execution.service";
export { executionRoutes } from "./routes/execution.routes";

export function createExecutionService(
  agreementRepo: IAgreementRepository,
  assetRepo: IAssetRepository,
): ExecutionService {
  return new ExecutionService(agreementRepo, assetRepo);
}
