"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { FundingProgress } from "@/domains/auction/components/funding-progress";
import { BuyoutCard } from "@/domains/auction/components/buyout-card";
import { auctionRepository } from "@/domains/auction/repositories/auction.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { CampaignStatus, BuyoutStatus } from "@/domains/auction/entities/auction";
import { Banknote } from "lucide-react";

type MainTab = "campaigns" | "buyouts";
type CampaignFilter = "all" | CampaignStatus;
type BuyoutFilter = "all" | BuyoutStatus;

export default function AuctionsPage() {
  const t = useTranslations("auction");
  const [mainTab, setMainTab] = useState<MainTab>("campaigns");
  const [campaignFilter, setCampaignFilter] = useState<CampaignFilter>("all");
  const [buyoutFilter, setBuyoutFilter] = useState<BuyoutFilter>("all");

  return (
    <div className="space-y-6">
      <Tabs value={mainTab} onValueChange={(v) => setMainTab(v as MainTab)}>
        <TabsList>
          <TabsTrigger value="campaigns">{t("fundingCampaign")}</TabsTrigger>
          <TabsTrigger value="buyouts">{t("buyoutProposal")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {mainTab === "campaigns" ? (
        <CampaignsList filter={campaignFilter} onFilterChange={setCampaignFilter} />
      ) : (
        <BuyoutsList filter={buyoutFilter} onFilterChange={setBuyoutFilter} />
      )}
    </div>
  );
}

function CampaignsList({
  filter,
  onFilterChange,
}: {
  filter: CampaignFilter;
  onFilterChange: (f: CampaignFilter) => void;
}) {
  const t = useTranslations("auction");
  const filters = { status: filter === "all" ? undefined : filter };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      auctionRepository.listCampaigns(params),
    [],
  );
  const { items, pagination, isLoading, error, page, setPage, reload } =
    usePaginatedList(fetchFn, filters);

  return (
    <ListPage
      title={t("fundingCampaign")}
      toolbar={
        <Tabs value={filter} onValueChange={(v) => onFilterChange(v as CampaignFilter)}>
          <TabsList>
            <TabsTrigger value="all">{t("all")}</TabsTrigger>
            <TabsTrigger value="open">{t("campaignStatus.open")}</TabsTrigger>
            <TabsTrigger value="funded">{t("campaignStatus.funded")}</TabsTrigger>
            <TabsTrigger value="failed">{t("campaignStatus.failed")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Banknote}
      emptyTitle={t("noCampaigns")}
      emptyDescription={t("noCampaignsDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((c) => (
        <Link key={c.assetId} href={`/auctions/campaigns/${c.assetId}`}>
          <FundingProgress campaign={c} />
        </Link>
      ))}
    </ListPage>
  );
}

function BuyoutsList({
  filter,
  onFilterChange,
}: {
  filter: BuyoutFilter;
  onFilterChange: (f: BuyoutFilter) => void;
}) {
  const t = useTranslations("auction");
  const filters = { status: filter === "all" ? undefined : filter };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      auctionRepository.listBuyouts(params),
    [],
  );
  const { items, pagination, isLoading, error, page, setPage, reload } =
    usePaginatedList(fetchFn, filters);

  return (
    <ListPage
      title={t("buyoutProposal")}
      toolbar={
        <Tabs value={filter} onValueChange={(v) => onFilterChange(v as BuyoutFilter)}>
          <TabsList>
            <TabsTrigger value="all">{t("all")}</TabsTrigger>
            <TabsTrigger value="proposed">{t("buyoutStatus.proposed")}</TabsTrigger>
            <TabsTrigger value="accepted">{t("buyoutStatus.accepted")}</TabsTrigger>
            <TabsTrigger value="rejected">{t("buyoutStatus.rejected")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Banknote}
      emptyTitle={t("noBuyouts")}
      emptyDescription={t("noBuyoutsDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((b) => (
        <Link key={`${b.assetId}-${b.buyoutId}`} href={`/auctions/buyouts/${b.assetId}/${b.buyoutId}`}>
          <BuyoutCard buyout={b} />
        </Link>
      ))}
    </ListPage>
  );
}
