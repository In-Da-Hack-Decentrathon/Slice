"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { LegalTaskCard } from "@/domains/notary/components/legal-task-card";
import { notaryRoundsRepository } from "@/domains/notary/repositories/notary-rounds.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { LegalTaskStatus } from "@/domains/notary/entities/notary";
import { FileCheck } from "lucide-react";

type Filter = "all" | LegalTaskStatus;

export default function LegalTasksPage() {
  const t = useTranslations("legal");
  const [filter, setFilter] = useState<Filter>("available");

  const filters = { status: filter === "all" ? undefined : filter };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      notaryRoundsRepository.listLegalTasks(params),
    [],
  );

  const { items, pagination, isLoading, error, page, setPage, reload } =
    usePaginatedList(fetchFn, filters);

  return (
    <ListPage
      title={t("title")}
      description={t("description")}
      toolbar={
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="available">{t("status.available")}</TabsTrigger>
            <TabsTrigger value="claimed">{t("status.claimed")}</TabsTrigger>
            <TabsTrigger value="completed">{t("status.completed")}</TabsTrigger>
            <TabsTrigger value="expired">{t("status.expired")}</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={FileCheck}
      emptyTitle={t("empty")}
      emptyDescription={t("emptyDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((task) => (
        <Link key={task.assetId} href={`/legal/${task.assetId}`}>
          <LegalTaskCard task={task} />
        </Link>
      ))}
    </ListPage>
  );
}
