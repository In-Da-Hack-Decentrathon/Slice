import { describe, test, expect, beforeEach } from "bun:test";
import { NotaryService } from "./notary.service";
import { InMemoryNotaryRepository } from "../repositories/notary.repository.mock";
import { InMemoryLegalTaskRepository } from "../repositories/legal-task.repository.mock";
import { NotaryRoundType, LegalTaskStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";

describe("NotaryService", () => {
  let service: NotaryService;
  let notaryRepo: InMemoryNotaryRepository;
  let legalTaskRepo: InMemoryLegalTaskRepository;

  beforeEach(() => {
    notaryRepo = new InMemoryNotaryRepository();
    legalTaskRepo = new InMemoryLegalTaskRepository();
    service = new NotaryService(notaryRepo, legalTaskRepo);
  });

  // --- Notary rounds ---

  test("startRound + getRound returns active round", async () => {
    const deadline = new Date(Date.now() + 86400_000);
    await service.startRound("asset-1", NotaryRoundType.PreCheck, 3, 5000, deadline);

    const round = await service.getRound("asset-1", NotaryRoundType.PreCheck);
    expect(round.assetId).toBe("asset-1");
    expect(round.roundType).toBe(NotaryRoundType.PreCheck);
    expect(round.status).toBe("active");
    expect(round.requiredVotes).toBe(3);
    expect(round.quorumBps).toBe(5000);
    expect(round.totalWeight).toBe(0);
    expect(round.acceptWeight).toBe(0);
  });

  test("castVote updates round weights", async () => {
    const deadline = new Date(Date.now() + 86400_000);
    await service.startRound("asset-2", NotaryRoundType.PostCheck, 2, 5000, deadline);

    await service.castVote("asset-2", NotaryRoundType.PostCheck, "notary-A", true, "0xabc");
    await service.castVote("asset-2", NotaryRoundType.PostCheck, "notary-B", false, "0xdef");

    const round = await service.getRound("asset-2", NotaryRoundType.PostCheck);
    expect(round.totalWeight).toBe(2);
    expect(round.acceptWeight).toBe(1);

    const voteA = await service.getVote("asset-2", NotaryRoundType.PostCheck, "notary-A");
    expect(voteA.isValid).toBe(true);
    expect(voteA.weight).toBe(1);

    const voteB = await service.getVote("asset-2", NotaryRoundType.PostCheck, "notary-B");
    expect(voteB.isValid).toBe(false);
  });

  test("finalizeRound sets status to finalized", async () => {
    const deadline = new Date(Date.now() + 86400_000);
    await service.startRound("asset-3", NotaryRoundType.PreCheck, 1, 5000, deadline);
    await service.castVote("asset-3", NotaryRoundType.PreCheck, "notary-X", true, "0x111");
    await service.finalizeRound("asset-3", NotaryRoundType.PreCheck);

    const round = await service.getRound("asset-3", NotaryRoundType.PreCheck);
    expect(round.status).toBe("finalized");
  });

  test("getRound throws NotFoundError for missing round", async () => {
    expect(service.getRound("missing", NotaryRoundType.PreCheck)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getVote throws NotFoundError for missing vote", async () => {
    expect(
      service.getVote("missing", NotaryRoundType.PreCheck, "nobody"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  // --- Legal tasks ---

  test("createLegalTask + getLegalTask returns available task", async () => {
    const task = await service.createLegalTask("asset-10");
    expect(task.assetId).toBe("asset-10");
    expect(task.status).toBe(LegalTaskStatus.Available);
    expect(task.lawyer).toBeNull();

    const fetched = await service.getLegalTask("asset-10");
    expect(fetched.assetId).toBe("asset-10");
  });

  test("claimTask + uploadDocs flow", async () => {
    await service.createLegalTask("asset-11");
    await service.claimLegalTask("asset-11", "lawyer-1");

    let task = await service.getLegalTask("asset-11");
    expect(task.status).toBe(LegalTaskStatus.Claimed);
    expect(task.lawyer).toBe("lawyer-1");
    expect(task.deadline).not.toBeNull();

    await service.uploadLegalDocs("asset-11", "lawyer-1", "0xdochash");

    task = await service.getLegalTask("asset-11");
    expect(task.status).toBe(LegalTaskStatus.Completed);
    expect(task.spvDocumentHash).toBe("0xdochash");
  });

  test("slashAndRequeue resets task to available", async () => {
    await service.createLegalTask("asset-12");
    await service.claimLegalTask("asset-12", "lawyer-2");
    await service.slashAndRequeue("asset-12");

    const task = await service.getLegalTask("asset-12");
    expect(task.status).toBe(LegalTaskStatus.Available);
    expect(task.lawyer).toBeNull();
  });

  test("getLegalTask throws NotFoundError for missing task", async () => {
    expect(service.getLegalTask("missing")).rejects.toBeInstanceOf(NotFoundError);
  });
});
