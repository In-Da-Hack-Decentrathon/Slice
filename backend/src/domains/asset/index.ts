import { AssetService } from "./services/asset.service";
import { InMemoryAssetRepository } from "./repositories/asset.repository.mock";
import { InMemoryVerificationRequestRepository } from "./repositories/verification-request.repository.mock";
import { SolanaAssetRepository } from "./repositories/asset.repository.solana";
import type { IAssetRepository } from "./repositories/asset.repository";
import type { IrysService } from "../../shared/irys.service";

export { AssetService } from "./services/asset.service";
export { assetRoutes } from "./routes/asset.routes";

export function createAssetService(mode: string, irysService?: IrysService): { service: AssetService; assetRepo: IAssetRepository } {
  const assetRepo = mode === "live" ? new SolanaAssetRepository() : new InMemoryAssetRepository();
  const vrRepo = new InMemoryVerificationRequestRepository();
  return { service: new AssetService(assetRepo, vrRepo, irysService), assetRepo };
}
