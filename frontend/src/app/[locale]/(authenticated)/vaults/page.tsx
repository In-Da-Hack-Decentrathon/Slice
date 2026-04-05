"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { VaultCard } from "@/domains/vault/components/vault-card";
import { vaultRepository } from "@/domains/vault/repositories/vault.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { VaultStatus } from "@/domains/vault/entities/vault";
import { Vault } from "lucide-react";

type Filter = "all" | VaultStatus;

export default function VaultsPage() {
  const t = useTranslations("vault");
  const [filter, setFilter] = useState<Filter>("all");

  const filters = { status: filter === "all" ? undefined : filter };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      vaultRepository.list(params),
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
            <TabsTrigger value="active">{t("status.active")}</TabsTrigger>
            <TabsTrigger value="buyout_proposed">{t("status.buyout_proposed")}</TabsTrigger>
            <TabsTrigger value="dissolved">{t("status.dissolved")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Vault}
      emptyTitle={t("empty")}
      emptyDescription={t("emptyDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((vault) => (
        <Link key={vault.assetId} href={`/assets/${vault.assetId}`}>
          <VaultCard vault={vault} />
        </Link>
      ))}
    </ListPage>
  );
}
