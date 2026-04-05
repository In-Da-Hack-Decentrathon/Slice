import type { ILegalTaskRepository } from "./legal-task.repository";
import type { LegalTask } from "../entities/legal-task";
import { LegalTaskStatus } from "../../../shared/types";
import { type PaginationParams, paginate } from "../../../shared/pagination";

export class InMemoryLegalTaskRepository implements ILegalTaskRepository {
  private tasks = new Map<string, LegalTask>();

  async createTask(assetId: string): Promise<LegalTask> {
    const task: LegalTask = {
      assetId,
      status: LegalTaskStatus.Available,
      lawyer: null,
      claimedAt: null,
      deadline: null,
      spvDocumentHash: null,
    };
    this.tasks.set(assetId, task);
    return task;
  }

  async claimTask(assetId: string, lawyer: string): Promise<void> {
    const task = this.tasks.get(assetId);
    if (!task) throw new Error(`LegalTask not found: ${assetId}`);
    task.lawyer = lawyer;
    task.status = LegalTaskStatus.Claimed;
    task.claimedAt = new Date();
    task.deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  }

  async uploadDocuments(assetId: string, lawyer: string, spvDocumentHash: string): Promise<void> {
    const task = this.tasks.get(assetId);
    if (!task) throw new Error(`LegalTask not found: ${assetId}`);
    task.spvDocumentHash = spvDocumentHash;
    task.status = LegalTaskStatus.Completed;
  }

  async slashAndRequeue(assetId: string): Promise<void> {
    const task = this.tasks.get(assetId);
    if (!task) throw new Error(`LegalTask not found: ${assetId}`);
    task.status = LegalTaskStatus.Available;
    task.lawyer = null;
    task.claimedAt = null;
    task.deadline = null;
    task.spvDocumentHash = null;
  }

  async findAll(
    filter?: { status?: LegalTaskStatus },
    pagination?: PaginationParams,
  ): Promise<{ tasks: LegalTask[]; total: number }> {
    let tasks = Array.from(this.tasks.values());
    if (filter?.status) {
      tasks = tasks.filter((t) => t.status === filter.status);
    }
    // Sort by claimedAt desc where available, nulls last
    tasks.sort((a, b) => {
      const aTime = a.claimedAt?.getTime() ?? 0;
      const bTime = b.claimedAt?.getTime() ?? 0;
      return (pagination?.sortOrder === "asc") ? aTime - bTime : bTime - aTime;
    });
    if (!pagination) return { tasks, total: tasks.length };
    const result = paginate(tasks, pagination);
    return { tasks: result.items, total: result.total };
  }

  async getTask(assetId: string): Promise<LegalTask | null> {
    return this.tasks.get(assetId) ?? null;
  }
}
