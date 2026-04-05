"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { NotaryRoundCard } from "@/domains/notary/components/notary-round-card";
import { notaryRoundsRepository } from "@/domains/notary/repositories/notary-rounds.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { Gavel } from "lucide-react";

type Filter = "all" | "active" | "finalized" | "failed";

export default function NotaryRoundsPage() {
  const t = useTranslations("notaryRounds");
  const [filter, setFilter] = useState<Filter>("all");

  const filters = { status: filter === "all" ? undefined : filter };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      notaryRoundsRepository.listRounds(params),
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
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="finalized">Finalized</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Gavel}
      emptyTitle={t("empty")}
      emptyDescription={t("emptyDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((round) => (
        <Link
          key={`${round.assetId}-${round.roundType}`}
          href={`/notary/rounds/${round.assetId}/${round.roundType}`}
        >
          <NotaryRoundCard round={round} />
        </Link>
      ))}
    </ListPage>
  );
}
