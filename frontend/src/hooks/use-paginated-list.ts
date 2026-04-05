"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PaginatedResponse, PaginationMeta, PaginationParams } from "@/shared/types";

interface UsePaginatedListOptions {
  /** Items per page (default 20) */
  pageSize?: number;
}

interface UsePaginatedListReturn<T> {
  items: T[];
  pagination: PaginationMeta | null;
  isLoading: boolean;
  error: string | null;
  page: number;
  setPage: (page: number) => void;
  reload: () => void;
}

/**
 * Generic hook for paginated API lists.
 *
 * @param fetchFn - repository method that accepts PaginationParams + filters
 * @param filters - filter object (status, search, etc.) — triggers reload on change
 * @param options - { pageSize }
 */
export function usePaginatedList<
  T,
  F extends Record<string, unknown>,
>(
  fetchFn: (params: PaginationParams & F) => Promise<PaginatedResponse<T>>,
  filters: F,
  options?: UsePaginatedListOptions,
): UsePaginatedListReturn<T> {
  const pageSize = options?.pageSize ?? 20;
  const [items, setItems] = useState<T[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPageState] = useState(1);

  // Serialize filters to detect changes
  const filtersKey = JSON.stringify(filters);
  const prevFiltersKey = useRef(filtersKey);

  // Reset page when filters change
  useEffect(() => {
    if (prevFiltersKey.current !== filtersKey) {
      prevFiltersKey.current = filtersKey;
      setPageState(1);
    }
  }, [filtersKey]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const offset = (page - 1) * pageSize;
      const result = await fetchFn({
        ...filters,
        limit: pageSize,
        offset,
      } as PaginationParams & F);
      setItems(result.data);
      setPagination(result.pagination);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
      setItems([]);
      setPagination(null);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, filtersKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const setPage = useCallback((p: number) => {
    setPageState(Math.max(1, p));
  }, []);

  return { items, pagination, isLoading, error, page, setPage, reload: load };
}
