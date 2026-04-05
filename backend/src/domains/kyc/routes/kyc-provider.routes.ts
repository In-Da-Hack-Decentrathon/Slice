import { Elysia, t } from "elysia";
import { getKycProvider, listKycProviders } from "../providers";
import type { IdentityService } from "../../identity/services/identity.service";
import { DomainError, ValidationError } from "../../../shared/errors";
import { KycProvider } from "../../../shared/types";

export function kycProviderRoutes(identityService: IdentityService) {
  return new Elysia({ prefix: "/api/v1/kyc" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
      if (error instanceof Error && error.message.includes("coming soon")) {
        set.status = 501;
        return { error: error.message };
      }
    })
    .get(
      "/providers",
      () => {
        return { data: listKycProviders() };
      },
      {
        detail: { summary: "List KYC providers and status", tags: ["KYC"] },
      },
    )
    .post(
      "/start",
      async ({ body }) => {
        const provider = getKycProvider(body.provider as unknown as KycProvider);
        if (!provider.enabled) {
          throw new ValidationError(`${provider.name} is not available yet`);
        }
        const { sessionUrl } = await provider.createSession(body.walletAddress, body.email);
        return { data: { provider: provider.name, sessionUrl } };
      },
      {
        body: t.Object({
          provider: t.Number(),
          walletAddress: t.String(),
          email: t.String(),
        }),
        detail: { summary: "Start KYC verification session", tags: ["KYC"] },
      },
    )
    .post(
      "/webhook/:provider",
      async ({ params, body }) => {
        const providerNum = Number(params.provider) as KycProvider;
        const provider = getKycProvider(providerNum);
        const result = await provider.handleWebhook(body);

        // Create KYC attestation on-chain (via identity service)
        const attestation = await identityService.createKycAttestation(
          (body as any).walletAddress,
          result.provider,
          result.statusHash,
          result.expiresAt,
        );

        return { data: { result, attestation } };
      },
      {
        params: t.Object({ provider: t.String() }),
        detail: { summary: "KYC provider webhook", tags: ["KYC"] },
      },
    )
    .post(
      "/mock",
      async ({ body }) => {
        const provider = getKycProvider(KycProvider.Mock);
        const result = await provider.handleWebhook({ walletAddress: body.walletAddress });
        const attestation = await identityService.createKycAttestation(
          body.walletAddress,
          result.provider,
          result.statusHash,
          result.expiresAt,
        );
        return { data: { ...result, attestation } };
      },
      {
        body: t.Object({ walletAddress: t.String() }),
        detail: { summary: "Mock KYC — devnet only", tags: ["KYC"] },
      },
    );
}
