import { describe, test, expect, beforeEach } from "bun:test";
import { AppraisalService } from "./appraisal.service";
import { InMemoryAppraisalRepository } from "../repositories/appraisal.repository.mock";
import { AppraisalRoundStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";

describe("AppraisalService", () => {
  let service: AppraisalService;
  let repo: InMemoryAppraisalRepository;

  beforeEach(() => {
    repo = new InMemoryAppraisalRepository();
    service = new AppraisalService(repo);
  });

  describe("startRound", () => {
    test("creates a round in CommitPhase", async () => {
      const deadline = new Date(Date.now() + 3600_000);
      await service.startRound("asset1", 3, deadline);

      const round = await service.getRound("asset1");
      expect(round.assetId).toBe("asset1");
      expect(round.status).toBe(AppraisalRoundStatus.CommitPhase);
      expect(round.requiredAppraisals).toBe(3);
    });
  });

  describe("submitCommitment", () => {
    test("stores a commit for an appraiser", async () => {
      const deadline = new Date(Date.now() + 3600_000);
      await service.startRound("asset1", 3, deadline);
      await service.submitCommitment("asset1", "appraiser1", "hash123", 5000);

      const commit = await service.getCommit("asset1", "appraiser1");
      expect(commit.assetId).toBe("asset1");
      expect(commit.appraiser).toBe("appraiser1");
      expect(commit.commitmentHash).toBe("hash123");
      expect(commit.stakeLamports).toBe(5000);
      expect(commit.revealed).toBe(false);
    });
  });

  describe("revealAppraisal", () => {
    test("updates commit with revealed values", async () => {
      const deadline = new Date(Date.now() + 3600_000);
      await service.startRound("asset1", 3, deadline);
      await service.submitCommitment("asset1", "appraiser1", "hash123", 5000);
      await service.revealAppraisal("asset1", "appraiser1", 100_000, 10, "salt1");

      const commit = await service.getCommit("asset1", "appraiser1");
      expect(commit.revealed).toBe(true);
      expect(commit.revealedPrice).toBe(100_000);
      expect(commit.revealedMinHolders).toBe(10);
    });
  });

  describe("finalizeAppraisal", () => {
    test("computes median price from revealed commits", async () => {
      const deadline = new Date(Date.now() + 3600_000);
      await service.startRound("asset1", 3, deadline);

      await service.submitCommitment("asset1", "a1", "h1", 5000);
      await service.submitCommitment("asset1", "a2", "h2", 5000);
      await service.submitCommitment("asset1", "a3", "h3", 5000);

      await service.revealAppraisal("asset1", "a1", 100, 10, "s1");
      await service.revealAppraisal("asset1", "a2", 200, 20, "s2");
      await service.revealAppraisal("asset1", "a3", 300, 30, "s3");

      await service.finalizeAppraisal("asset1");

      const round = await service.getRound("asset1");
      expect(round.status).toBe(AppraisalRoundStatus.Finalized);
      expect(round.medianPrice).toBe(200);
      expect(round.minFractionHolders).toBe(20);
    });
  });

  describe("getRound", () => {
    test("throws NotFoundError when round does not exist", async () => {
      expect(service.getRound("nonexistent")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("getCommit", () => {
    test("throws NotFoundError when commit does not exist", async () => {
      expect(service.getCommit("asset1", "unknown")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("getCommitsForRound", () => {
    test("returns all commits for a given asset", async () => {
      const deadline = new Date(Date.now() + 3600_000);
      await service.startRound("asset1", 2, deadline);
      await service.submitCommitment("asset1", "a1", "h1", 5000);
      await service.submitCommitment("asset1", "a2", "h2", 5000);

      const commits = await service.getCommitsForRound("asset1");
      expect(commits).toHaveLength(2);
    });
  });
});
