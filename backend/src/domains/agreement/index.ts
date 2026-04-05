import { AgreementService } from "./services/agreement.service";
import { InMemoryAgreementRepository } from "./repositories/agreement.repository.mock";
import { InMemoryAgreementVoteRepository } from "./repositories/agreement-vote.repository.mock";
import { SolanaAgreementRepository } from "./repositories/agreement.repository.solana";
import type { IAssetRepository } from "../asset/repositories/asset.repository";
import type { IAgreementRepository } from "./repositories/agreement.repository";

export { AgreementService } from "./services/agreement.service";
export { agreementRoutes } from "./routes/agreement.routes";
export { transferRoutes } from "./routes/transfer.routes";

export type { IAgreementVoteRepository } from "./repositories/agreement-vote.repository";

export function createAgreementService(
  mode: string,
  assetRepo: IAssetRepository,
): { service: AgreementService; agreementRepo: IAgreementRepository; voteRepo: import("./repositories/agreement-vote.repository").IAgreementVoteRepository } {
  const agreementRepo: IAgreementRepository =
    mode === "live" ? new SolanaAgreementRepository() : new InMemoryAgreementRepository();
  const voteRepo = new InMemoryAgreementVoteRepository();
  return { service: new AgreementService(agreementRepo, assetRepo, voteRepo), agreementRepo, voteRepo };
}
