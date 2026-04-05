import { api } from "@/lib/api/client";
import type { ExplorerResponse } from "../entities/explorer";

export interface ExplorerRepository {
  search(q: string, depth?: number): Promise<ExplorerResponse>;
}

export const explorerRepository: ExplorerRepository = {
  async search(q, depth = 3) {
    return api.getRaw(`/api/v1/explorer/search?q=${encodeURIComponent(q)}&depth=${depth}`);
  },
};
