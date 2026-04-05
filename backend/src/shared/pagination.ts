import { t } from "elysia";

export interface PaginationParams {
  limit: number;
  offset: number;
  sortOrder: "asc" | "desc";
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** Parse raw query params into validated PaginationParams. */
export function parsePagination(query: {
  limit?: number;
  offset?: number;
  sortOrder?: string;
}): PaginationParams {
  const limit = Math.min(Math.max(Number(query.limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const offset = Math.max(Number(query.offset) || 0, 0);
  const sortOrder = query.sortOrder === "asc" ? "asc" : "desc";
  return { limit, offset, sortOrder };
}

/** Apply pagination (slice) to an already-sorted array. Returns PaginatedResult. */
export function paginate<T>(list: T[], params: PaginationParams): PaginatedResult<T> {
  const total = list.length;
  const items = list.slice(params.offset, params.offset + params.limit);
  return {
    items,
    total,
    limit: params.limit,
    offset: params.offset,
    hasMore: params.offset + params.limit < total,
  };
}

/** Sort an array by a Date field descending or ascending. */
export function sortByDate<T>(list: T[], field: keyof T, order: "asc" | "desc"): T[] {
  return [...list].sort((a, b) => {
    const aTime = (a[field] as unknown as Date)?.getTime?.() ?? 0;
    const bTime = (b[field] as unknown as Date)?.getTime?.() ?? 0;
    return order === "asc" ? aTime - bTime : bTime - aTime;
  });
}

/** Elysia query schema for pagination params. Merge with domain-specific filters. */
export const PaginationQuery = {
  limit: t.Optional(t.Number({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Number({ minimum: 0 })),
  sortOrder: t.Optional(t.Union([t.Literal("asc"), t.Literal("desc")])),
};

/** Wrap a PaginatedResult into the standard API response envelope. */
export function paginatedResponse<T>(result: PaginatedResult<T>) {
  return {
    data: result.items,
    pagination: {
      total: result.total,
      limit: result.limit,
      offset: result.offset,
      hasMore: result.hasMore,
    },
  };
}
