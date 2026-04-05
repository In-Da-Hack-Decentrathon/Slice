import { Elysia } from "elysia";
import { swagger } from "@elysiajs/swagger";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "./mcp";
import { healthRoutes } from "./routes";
import { config } from "./config";
import { createIdentityService, identityRoutes } from "./domains/identity";
import { createAssetService, assetRoutes } from "./domains/asset";
import { createAgreementService, agreementRoutes, transferRoutes } from "./domains/agreement";
import { createExecutionService, executionRoutes } from "./domains/execution";
import { createAuthService, authRoutes, accountRoutes } from "./domains/auth";
import { kycProviderRoutes } from "./domains/kyc";
import { createComplianceService, complianceRoutes } from "./domains/compliance";
import { createAppraisalService, appraisalRoutes } from "./domains/appraisal";
import { createVaultService, vaultRoutes } from "./domains/vault";
import { createNotaryService, notaryComplianceRoutes } from "./domains/notary";
import { createAuctionService, auctionRoutes } from "./domains/auction";
import { createMarketService, marketRoutes } from "./domains/market";
import { createExplorerService, explorerRoutes } from "./domains/explorer";
import { IrysService } from "./shared/irys.service";
import { apiKeyMiddleware } from "./shared/api-key.middleware";
import { kratosBffPlugin } from "./kratosBffPlugin";
import { notaryBallotsPlugin } from "./notaryBallots";
import { solanaNotaryPlugin } from "./solanaNotary";

const mcp = createMcpServer();
const mcpTransport = new WebStandardStreamableHTTPServerTransport({
  sessionIdGenerator: () => crypto.randomUUID(),
});
const mcpConnectOnce = (() => {
  let p: Promise<void> | undefined;
  return () => {
    if (!p) p = mcp.connect(mcpTransport);
    return p;
  };
})();

// DI: create services
const mode = config.onlyMock ? "mock" : "live";
const irysService = config.oracleKeyPath ? new IrysService(config.oracleKeyPath) : undefined;
const { service: identityService, userRepo } = createIdentityService(mode);
const { service: assetService, assetRepo } = createAssetService(mode, irysService);
const { service: agreementService, agreementRepo, voteRepo } = createAgreementService(mode, assetRepo);
const executionService = createExecutionService(agreementRepo, assetRepo);
const authService = createAuthService(false); // always use PG for auth persistence across restarts
const complianceService = createComplianceService(identityService);
const { service: appraisalService, appraisalRepo } = createAppraisalService(mode);
const { service: vaultService, vaultRepo } = createVaultService(mode);
const { service: notaryService, notaryRepo, legalRepo } = createNotaryService(mode);
const { service: auctionService, campaignRepo, buyoutRepo } = createAuctionService(mode);
const { service: marketService, marketRepo } = createMarketService(mode);
const explorerService = createExplorerService(
  userRepo, assetRepo, agreementRepo, voteRepo,
  vaultRepo as any, campaignRepo as any, buyoutRepo as any,
  marketRepo as any, notaryRepo, legalRepo, appraisalRepo,
  identityService,
);

// Seed KZ data into in-memory repos on startup (mock mode)
if (config.onlyMock) {
  const { seedKzInMemory } = await import("./db/seeds/seed-kz-inmemory");
  await seedKzInMemory(
    assetRepo,
    vaultRepo as any,
    campaignRepo as any,
    buyoutRepo as any,
    userRepo,
    agreementRepo,
    voteRepo,
    notaryRepo,
    legalRepo,
    appraisalRepo,
    marketRepo as any,
  );
}

export const agreementServiceRef = agreementService;

export const app = new Elysia()
  .use(apiKeyMiddleware)
  .use(
    swagger({
      documentation: {
        info: {
          title: "Slide API",
          version: "0.1.0",
          description: "Slide backend API",
        },
        tags: [
          { name: "Health", description: "Health check endpoints" },
          { name: "Auth", description: "Authentication (TOTP + Web3)" },
          { name: "Identity", description: "User registration, keys" },
          { name: "KYC", description: "KYC providers and attestations" },
          { name: "Compliance", description: "Compliance gates, disclosures, eligibility" },
          { name: "Assets", description: "Asset management" },
          { name: "Verification", description: "Asset verification workflow" },
          { name: "Deals", description: "Agreement management" },
          { name: "Execution", description: "Deal execution and expiry" },
          { name: "Transfers", description: "Forced transfers and Oracle Council voting" },
          { name: "Appraisal", description: "Blind commit-reveal asset evaluation" },
          { name: "Vault", description: "Token-2022 fractional NFT vaults" },
          { name: "Auction", description: "Funding campaigns and buyout voting" },
          { name: "Market", description: "Hybrid off-chain orderbook + on-chain settlement" },
          { name: "Explorer", description: "Blockchain explorer — search and discover related entities" },
          { name: "MCP", description: "Model Context Protocol endpoints" },
          { name: "Kratos BFF", description: "Ory Kratos proxy, browser session, wallet link (STA-88 / ADR STA-82)" },
          { name: "Notary", description: "Notary ballot API (in-memory MVP)" },
          { name: "Solana", description: "Decentralized notary on-chain reads" },
        ],
      },
      path: "/docs",
    })
  )
  .use(healthRoutes)
  .use(authRoutes(authService))
  .use(accountRoutes(authService))
  .use(identityRoutes(identityService))
  .use(kycProviderRoutes(identityService))
  .use(complianceRoutes(complianceService))
  .use(assetRoutes(assetService))
  .use(agreementRoutes(agreementService))
  .use(transferRoutes(agreementService))
  .use(executionRoutes(executionService))
  .use(appraisalRoutes(appraisalService))
  .use(vaultRoutes(vaultService))
  .use(notaryComplianceRoutes(notaryService))
  .use(auctionRoutes(auctionService, assetRepo))
  .use(marketRoutes(marketService, assetRepo))
  .use(explorerRoutes(explorerService))
  .use(kratosBffPlugin())
  .use(notaryBallotsPlugin)
  .use(solanaNotaryPlugin())
  // MCP Streamable HTTP (Web Standard Request/Response; replaces deprecated SSE transport)
  .all("/mcp", async ({ request }) => {
    await mcpConnectOnce();
    return mcpTransport.handleRequest(request);
  }, {
    detail: {
      summary: "MCP Streamable HTTP",
      tags: ["MCP"],
    },
  });
