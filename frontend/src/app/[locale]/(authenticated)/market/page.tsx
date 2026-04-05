"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/ui/copy-button";
import { marketRepository } from "@/domains/market/repositories/market.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { MarketConfig } from "@/domains/market/entities/market";
import { Store, ImageIcon } from "lucide-react";

type Filter = "all" | "active" | "paused";

export default function MarketPage() {
  const t = useTranslations("market");

  const [filter, setFilter] = useState<Filter>("all");

  const filters = {
    paused: filter === "all" ? undefined : filter === "paused",
  };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      marketRepository.list(params),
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
            <TabsTrigger value="all">{t("all")}</TabsTrigger>
            <TabsTrigger value="active">{t("active")}</TabsTrigger>
            <TabsTrigger value="paused">{t("paused")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Store}
      emptyTitle={t("empty")}
      emptyDescription={t("emptyDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((market) => (
        <MarketCard key={market.fractionMint} market={market} />
      ))}
    </ListPage>
  );
}

function MarketCard({ market }: { market: MarketConfig }) {
  const t = useTranslations("market");
  const asset = market.asset;
  const thumbnail = asset?.photos?.[0];
  const chars = Object.entries(asset?.characteristics ?? {}).slice(0, 3);

  return (
    <Card className="overflow-hidden transition-colors hover:border-primary/30">
      <div className="flex">
        {/* Asset thumbnail */}
        <div className="relative w-32 shrink-0 bg-muted sm:w-40">
          {thumbnail ? (
            <img src={thumbnail} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center">
              <ImageIcon className="size-8 text-muted-foreground/30" />
            </div>
          )}
          <Badge
            variant={market.paused ? "secondary" : "default"}
            className="absolute right-1.5 top-1.5 text-xs"
          >
            {market.paused ? t("paused") : t("active")}
          </Badge>
        </div>

        {/* Content */}
        <CardContent className="flex-1 space-y-2.5 p-4">
          {asset ? (
            <p className="line-clamp-2 text-sm font-medium leading-snug">
              {asset.description}
            </p>
          ) : (
            <p className="font-mono text-xs text-muted-foreground">{market.assetId}</p>
          )}

          {chars.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {chars.map(([k, v]) => (
                <span key={k} className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                  {v}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("fractionMint")}</span>
              <span className="flex items-center gap-1 font-mono">
                {market.fractionMint.slice(0, 8)}...
                <CopyButton text={market.fractionMint} />
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{t("quoteMint")}</span>
              <span className="flex items-center gap-1 font-mono">
                {market.quoteMint.slice(0, 8)}...
                <CopyButton text={market.quoteMint} />
              </span>
            </div>
          </div>
        </CardContent>
      </div>
    </Card>
  );
}
