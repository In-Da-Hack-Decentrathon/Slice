"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { CopyButton } from "@/components/ui/copy-button";
import { transferRepository } from "@/domains/execution/repositories/transfer.repository";
import type { ActiveTransfer } from "@/domains/execution/repositories/transfer.repository";
import { useAuth } from "@/lib/auth/auth-context";
import { ArrowRightLeft } from "lucide-react";
import { format } from "date-fns";

type Tab = "active" | "pending";

export default function TransfersPage() {
  const t = useTranslations();
  const { user, isLoading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("active");
  const [activeTransfers, setActiveTransfers] = useState<ActiveTransfer[]>([]);
  const [pendingTransfers, setPendingTransfers] = useState<ActiveTransfer[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  const wallet = user?.walletAddress ?? null;

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const [active, pending] = await Promise.all([
        transferRepository.listActive(),
        wallet ? transferRepository.getPendingFor(wallet) : Promise.resolve([]),
      ]);
      setActiveTransfers(active);
      setPendingTransfers(pending);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load transfers");
      setLoadState("error");
    }
  }, [wallet]);

  useEffect(() => {
    if (authLoading) return;
    void loadData();
  }, [authLoading, loadData]);

  const displayed = useMemo(
    () => (tab === "active" ? activeTransfers : pendingTransfers),
    [tab, activeTransfers, pendingTransfers],
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("transfer.title")} />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="active">{t("transfer.active")}</TabsTrigger>
          <TabsTrigger value="pending">{t("transfer.pending")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {(authLoading || loadState === "loading") && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      )}

      {!authLoading && loadState === "error" && (
        <ErrorState description={loadError ?? undefined} onRetry={() => void loadData()} />
      )}

      {!authLoading && loadState === "idle" && displayed.length === 0 && (
        <EmptyState
          icon={ArrowRightLeft}
          title={t("transfer.empty")}
          description={t("transfer.emptyDescription")}
        />
      )}

      {!authLoading && loadState === "idle" && displayed.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {displayed.map((tr) => (
            <TransferCard key={tr.agreementId} transfer={tr} />
          ))}
        </div>
      )}
    </div>
  );
}

function TransferCard({ transfer }: { transfer: ActiveTransfer }) {
  const t = useTranslations("transfer");
  const totalVotes = transfer.approvalCount + transfer.rejectionCount;
  const progressPercent = transfer.minVoters > 0 ? (totalVotes / transfer.minVoters) * 100 : 0;

  return (
    <Link href={`/transfers/${transfer.agreementId}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-mono">{transfer.agreementId}</CardTitle>
            <Badge variant={transfer.reason === "court_order" ? "destructive" : "secondary"}>
              {transfer.reason === "court_order" ? t("courtOrder") : t("incapacitation")}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">{t("assetOwner")}</span>
              <div className="flex items-center gap-1 font-mono truncate">
                {transfer.assetOwner.slice(0, 8)}...
                <CopyButton text={transfer.assetOwner} />
              </div>
            </div>
            <div>
              <span className="text-muted-foreground">{t("proposedRecipient")}</span>
              <div className="flex items-center gap-1 font-mono truncate">
                {transfer.proposedRecipient.slice(0, 8)}...
                <CopyButton text={transfer.proposedRecipient} />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{t("votes")}: {totalVotes}/{transfer.minVoters}</span>
              <span className="text-success">{t("approvals")}: {transfer.approvalCount}</span>
              <span className="text-destructive">{t("rejections")}: {transfer.rejectionCount}</span>
            </div>
            <Progress value={progressPercent} className="h-1.5" />
          </div>

          <div className="text-xs text-muted-foreground">
            {t("votingEnds")}: {format(new Date(transfer.votingEnd), "MMM d, yyyy HH:mm")}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
