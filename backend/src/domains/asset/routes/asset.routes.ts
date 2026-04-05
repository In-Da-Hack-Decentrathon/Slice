import { Elysia, t } from "elysia";
import type { AssetService } from "../services/asset.service";
import { ConflictError, DomainError, FieldValidationError } from "../../../shared/errors";
import { PublicationStatus } from "../../../shared/types";
import { parsePagination, paginatedResponse, PaginationQuery } from "../../../shared/pagination";

export function assetRoutes(service: AssetService) {
  return new Elysia({ prefix: "/api/v1/assets" })
    .onError(({ error, set }) => {
      if (error instanceof FieldValidationError) {
        set.status = error.statusCode;
        return { error: error.message, fields: error.fields };
      }
      if (error instanceof ConflictError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .post(
      "/create",
      async ({ body }) => {
        const result = await service.createAsset({
          assetId: body.assetId,
          description: body.description,
          ownerWallet: body.ownerWallet,
          verificationThreshold: body.verificationThreshold,
          verifierWallets: body.verifierWallets,
          publicationStatus: body.publicationStatus as PublicationStatus | undefined,
          photos: body.photos,
          characteristics: body.characteristics as Record<string, string> | undefined,
        });

        // Upload attached files to Irys (if any)
        const files = body.files;
        const fileKeys = body.fileKeys;
        if (files && fileKeys && files.length > 0) {
          for (let i = 0; i < files.length; i++) {
            const key = fileKeys[i] ?? `doc_${i}`;
            try {
              await service.uploadDocument(result.asset.assetId, key, files[i]);
            } catch { /* non-blocking: asset created, upload failed */ }
          }
          // Refresh asset with uploaded documents
          const updated = await service.getAsset(result.asset.assetId);
          return { data: { ...result, asset: updated } };
        }

        return { data: result };
      },
      {
        body: t.Object({
          assetId: t.Optional(t.String()),
          description: t.String(),
          ownerWallet: t.String(),
          verificationThreshold: t.Number(),
          verifierWallets: t.Array(t.String()),
          publicationStatus: t.Optional(t.Union([t.Literal("draft"), t.Literal("published")])),
          photos: t.Optional(t.Array(t.String())),
          characteristics: t.Optional(t.Record(t.String(), t.String())),
          /** Optional: files to upload to Irys at creation time. */
          files: t.Optional(t.Array(t.File({ maxSize: "50m" }))),
          /** Keys for each file (same order as files[]). Defaults to "doc_0", "doc_1", etc. */
          fileKeys: t.Optional(t.Array(t.String())),
        }),
        detail: {
          summary: "Create asset and assign verifiers (with optional file upload)",
          description: "Create asset. Optionally attach files (multipart) — they will be uploaded to Irys (Arweave). Send as multipart/form-data when including files, or JSON without.",
          tags: ["Assets"],
        },
      },
    )
    .get(
      "/",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const result = await service.listAssets(
          {
            ownerWallet: query.ownerWallet,
            publicationStatus: query.publicationStatus as PublicationStatus | undefined,
            status: query.status as any,
            search: query.search,
          },
          pagination,
        );
        return paginatedResponse(result);
      },
      {
        query: t.Object({
          ownerWallet: t.Optional(t.String()),
          publicationStatus: t.Optional(t.Union([t.Literal("draft"), t.Literal("published")])),
          status: t.Optional(t.String()),
          search: t.Optional(t.String()),
          ...PaginationQuery,
        }),
        detail: {
          summary: "List asset definitions (optional filters + pagination)",
          description:
            "Supports Story 3 list view. Filter by owner, publication status, asset status, or free-text search. Paginated.",
          tags: ["Assets"],
        },
      },
    )
    .get(
      "/pending",
      async () => {
        const assets = await service.getPendingAssets();
        return { data: assets };
      },
      {
        detail: { summary: "List pending assets", tags: ["Assets"] },
      },
    )
    .get(
      "/my-reviews",
      async ({ query }) => {
        const reviews = await service.getMyReviews(query.wallet);
        return { data: reviews };
      },
      {
        query: t.Object({ wallet: t.String() }),
        detail: { summary: "Verifier dashboard: my assigned reviews", tags: ["Verification"] },
      },
    )
    .get(
      "/by-owner/:wallet",
      async ({ params }) => {
        const assets = await service.getAssetsByOwner(params.wallet);
        return { data: assets };
      },
      {
        params: t.Object({ wallet: t.String() }),
        detail: { summary: "List assets by owner", tags: ["Assets"] },
      },
    )
    .post(
      "/:id/publish",
      async ({ params }) => {
        const asset = await service.publishAsset(params.id);
        return { data: asset };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: {
          summary: "Publish draft asset definition",
          description: "Sets publicationStatus to published (idempotent if already published).",
          tags: ["Assets"],
        },
      },
    )
    .post(
      "/:id/photos",
      async ({ params, body }) => {
        const asset = await service.addPhotos(params.id, body.urls);
        return { data: asset };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({ urls: t.Array(t.String()) }),
        detail: { summary: "Add photos to asset", tags: ["Assets"] },
      },
    )
    .post(
      "/:id/documents/upload",
      async ({ params, body }) => {
        const result = await service.uploadDocument(params.id, body.key, body.file);
        return { data: result };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({
          file: t.File({ maxSize: "50m" }),
          key: t.String({ minLength: 1 }),
        }),
        detail: {
          summary: "Upload document to Irys (Arweave)",
          description: "Uploads a file to Irys devnet. Files > 1 MB are auto-compressed (gzip). Returns Irys TX ID and gateway URL.",
          tags: ["Assets"],
        },
      },
    )
    .patch(
      "/:id/characteristics",
      async ({ params, body }) => {
        const asset = await service.updateCharacteristics(params.id, body.characteristics as Record<string, string>);
        return { data: asset };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({ characteristics: t.Record(t.String(), t.String()) }),
        detail: { summary: "Update asset characteristics (merge)", tags: ["Assets"] },
      },
    )
    .get(
      "/:id",
      async ({ params }) => {
        const asset = await service.getAsset(params.id);
        return { data: asset };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: {
          summary: "Get asset details",
          description: "Accepts either `assetId` or stable `definitionId` (UUID).",
          tags: ["Assets"],
        },
      },
    )
    .get(
      "/:id/verifications",
      async ({ params }) => {
        const [verifications, requests] = await Promise.all([
          service.getVerifications(params.id),
          service.getVerificationRequests(params.id),
        ]);
        return { data: { verifications, requests } };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: { summary: "Get verification records", tags: ["Verification"] },
      },
    )
    .post(
      "/:id/review",
      async ({ params, body }) => {
        const result = await service.reviewAsset(params.id, body.action, body.notes);
        return { data: result };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({
          action: t.Union([t.Literal("approve"), t.Literal("reject")]),
          notes: t.Optional(t.String()),
        }),
        detail: { summary: "Approve/reject asset (Web2)", tags: ["Verification"] },
      },
    )
    .post(
      "/verify",
      async ({ body }) => {
        const result = await service.verifyAsset(
          body.assetId,
          body.verifierWallet,
          body.verifierNameHash,
          body.publicKeyUsed,
          body.signature,
        );
        return { data: result };
      },
      {
        body: t.Object({
          assetId: t.String(),
          verifierWallet: t.String(),
          verifierNameHash: t.String(),
          publicKeyUsed: t.String(),
          signature: t.String(),
        }),
        detail: {
          summary: "Record on-chain verification",
          description: "`assetId` may be the canonical asset id or `definitionId`.",
          tags: ["Verification"],
        },
      },
    );
}
