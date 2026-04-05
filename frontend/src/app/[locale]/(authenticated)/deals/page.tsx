"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Plus, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListPage } from "@/components/ui/list-page";
import { DealCard } from "@/domains/agreement/components/deal-card";
import { agreementRepository } from "@/domains/agreement/repositories/agreement.repository";
import { useAuth } from "@/lib/auth/auth-context";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { AgreementStatus } from "@/domains/agreement/entities/agreement";

type Filter = "all" | AgreementStatus;

export default function DealsPage() {
  const t = useTranslations();
  const { user, hasRole } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");

  const filters = {
    partyWallet: hasRole("admin") ? undefined : user?.walletAddress,
    status: filter === "all" ? undefined : filter,
  };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      agreementRepository.listPaginated(params),
    [],
  );

  const { items, pagination, isLoading, error, page, setPage, reload } =
    usePaginatedList(fetchFn, filters);

  return (
    <ListPage
      title={t("deal.list.title")}
      actions={
        <Button asChild>
          <Link href="/deals/create">
            <Plus data-icon="inline-start" />
            {t("deal.list.createDeal")}
          </Link>
        </Button>
      }
      toolbar={
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="all">{t("deal.list.all")}</TabsTrigger>
            <TabsTrigger value="proposed">{t("deal.status.proposed")}</TabsTrigger>
            <TabsTrigger value="accepted_and_locked">{t("deal.status.locked")}</TabsTrigger>
            <TabsTrigger value="executed">{t("deal.status.executed")}</TabsTrigger>
            <TabsTrigger value="expired_reverted">{t("deal.status.expired")}</TabsTrigger>
          </TabsList>
        </Tabs>
      }
      isLoading={isLoading}
      error={error}
      onRetry={reload}
      isEmpty={items.length === 0}
      emptyIcon={Handshake}
      emptyTitle={t("deal.list.empty")}
      emptyDescription={t("deal.list.emptyDescription")}
      emptyAction={{ label: t("deal.list.createDeal"), href: "/deals/create" }}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((deal) => (
        <DealCard key={deal.agreementId} deal={deal} />
      ))}
    </ListPage>
  );
}
