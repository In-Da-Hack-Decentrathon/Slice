"use client";

import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { DataPagination } from "@/components/ui/data-pagination";
import type { PaginationMeta } from "@/shared/types";
import type { LucideIcon } from "lucide-react";

interface ListPageProps {
  /** Page title */
  title: string;
  /** Optional description */
  description?: string;
  /** Optional action button (e.g. "Create") */
  actions?: ReactNode;
  /** Toolbar row between header and content (tabs, search, etc.) */
  toolbar?: ReactNode;
  /** Loading state */
  isLoading: boolean;
  /** Error message */
  error: string | null;
  /** Retry handler */
  onRetry: () => void;
  /** Whether items array is empty */
  isEmpty: boolean;
  /** Empty state config */
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: { label: string; href: string };
  /** Pagination */
  pagination: PaginationMeta | null;
  page: number;
  onPageChange: (page: number) => void;
  /** Card grid content */
  children: ReactNode;
}

export function ListPage({
  title,
  description,
  actions,
  toolbar,
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyAction,
  pagination,
  page,
  onPageChange,
  children,
}: ListPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} actions={actions} />

      {toolbar && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {toolbar}
        </div>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && error && (
        <ErrorState description={error} onRetry={onRetry} />
      )}

      {!isLoading && !error && isEmpty && (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      )}

      {!isLoading && !error && !isEmpty && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {children}
          </div>
          {pagination && (
            <DataPagination
              pagination={pagination}
              page={page}
              onPageChange={onPageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
