import { ExplorerService } from "./explorer.service";
import type { IUserRepository } from "../identity/repositories/user.repository";
import type { IAssetRepository } from "../asset/repositories/asset.repository";
import type { IAgreementRepository } from "../agreement/repositories/agreement.repository";
import type { IAgreementVoteRepository } from "../agreement/repositories/agreement-vote.repository";
import type { IVaultRepository } from "../vault/repositories/vault.repository";
import type { ICampaignRepository } from "../auction/repositories/campaign.repository";
import type { IBuyoutRepository } from "../auction/repositories/buyout.repository";
import type { IMarketRepository } from "../market/repositories/market.repository";
import type { INotaryRepository } from "../notary/repositories/notary.repository";
import type { ILegalTaskRepository } from "../notary/repositories/legal-task.repository";
import type { IAppraisalRepository } from "../appraisal/repositories/appraisal.repository";
import type { IdentityService } from "../identity/services/identity.service";

export { ExplorerService } from "./explorer.service";
export { explorerRoutes } from "./routes/explorer.routes";

export function createExplorerService(
  userRepo: IUserRepository,
  assetRepo: IAssetRepository,
  agreementRepo: IAgreementRepository,
  voteRepo: IAgreementVoteRepository,
  vaultRepo: IVaultRepository,
  campaignRepo: ICampaignRepository,
  buyoutRepo: IBuyoutRepository,
  marketRepo: IMarketRepository,
  notaryRepo: INotaryRepository,
  legalRepo: ILegalTaskRepository,
  appraisalRepo: IAppraisalRepository,
  identityService: IdentityService,
): ExplorerService {
  return new ExplorerService(
    userRepo, assetRepo, agreementRepo, voteRepo,
    vaultRepo, campaignRepo, buyoutRepo, marketRepo,
    notaryRepo, legalRepo, appraisalRepo, identityService,
  );
}
