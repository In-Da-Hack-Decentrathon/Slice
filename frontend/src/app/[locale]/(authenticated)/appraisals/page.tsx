"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { AppraisalRoundCard } from "@/domains/appraisal/components/appraisal-round-card";
import { appraisalRepository } from "@/domains/appraisal/repositories/appraisal.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { AppraisalRoundStatus } from "@/domains/appraisal/entities/appraisal";
import { BarChart3 } from "lucide-react";

type Filter = "all" | AppraisalRoundStatus;

export default function AppraisalsPage() {
  const t = useTranslations("appraisal");
  const [filter, setFilter] = useState<Filter>("all");

  const filters = { status: filter === "all" ? undefined : filter };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      appraisalRepository.listRounds(params),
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
            <TabsTrigger value="all">{t("status.commit_phase").replace("Commit Phase", "All")?.length ? "All" : "All"}</TabsTrigger>
            <TabsTrigger value="commit_phase">{t("status.commit_phase")}</TabsTrigger>
            <TabsTrigger value="reveal_phase">{t("status.reveal_phase")}</TabsTrigger>
            <TabsTrigger value="finalized">{t("status.finalized")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={BarChart3}
      emptyTitle={t("empty")}
      emptyDescription={t("emptyDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((round) => (
        <Link key={round.assetId} href={`/appraisals/${round.assetId}`}>
          <AppraisalRoundCard round={round} />
        </Link>
      ))}
    </ListPage>
  );
}
