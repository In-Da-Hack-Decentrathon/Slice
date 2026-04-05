"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Plus, Package, LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { SearchInput } from "@/components/ui/search-input";
import { AssetCard } from "@/domains/asset/components/asset-card";
import { assetRepository } from "@/domains/asset/repositories/asset.repository";
import { useAuth } from "@/lib/auth/auth-context";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { AssetStatus } from "@/domains/asset/entities/asset";

type Filter = "all" | AssetStatus;

export default function AssetsPage() {
  const t = useTranslations();
  const { user, hasRole } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const filters = {
    ownerWallet: hasRole("admin") ? undefined : user?.walletAddress,
    status: filter === "all" ? undefined : filter,
    search: search || undefined,
  };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      assetRepository.listPaginated(params),
    [],
  );

  const { items, pagination, isLoading, error, page, setPage, reload } =
    usePaginatedList(fetchFn, filters);

  return (
    <ListPage
      title={t("asset.list.title")}
      actions={
        <Button asChild>
          <Link href="/assets/create">
            <Plus data-icon="inline-start" />
            {t("asset.list.createFirst")}
          </Link>
        </Button>
      }
      toolbar={
        <>
          <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
            <TabsList>
              <TabsTrigger value="all">{t("asset.list.all")}</TabsTrigger>
              <TabsTrigger value="pending_verification">
                {t("asset.status.pending")}
              </TabsTrigger>
              <TabsTrigger value="verified">{t("asset.status.verified")}</TabsTrigger>
              <TabsTrigger value="fractionalized">{t("asset.status.fractionalized")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-2">
            <SearchInput
              value={search}
              onDebouncedChange={setSearch}
              placeholder={t("asset.list.searchPlaceholder")}
              className="w-48"
            />
            <div className="flex gap-1">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="icon-sm"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
              >
                <LayoutGrid className="size-4" />
              </Button>
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="icon-sm"
                onClick={() => setViewMode("table")}
                aria-label="Table view"
              >
                <List className="size-4" />
              </Button>
            </div>
          </div>
        </>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Package}
      emptyTitle={t("asset.list.empty")}
      emptyDescription={t("asset.list.emptyDescription")}
      emptyAction={{ label: t("asset.list.createFirst"), href: "/assets/create" }}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((asset) => (
        <AssetCard key={asset.assetId} asset={asset} />
      ))}
    </ListPage>
  );
}
