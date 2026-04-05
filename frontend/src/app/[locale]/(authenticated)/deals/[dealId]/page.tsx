"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DealStatusBadge } from "@/domains/agreement/components/deal-status-badge";
import { CopyButton } from "@/components/ui/copy-button";
import { Countdown } from "@/components/ui/countdown";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { agreementRepository } from "@/domains/agreement/repositories/agreement.repository";
import { AGREEMENT_TYPE_LABELS, type Agreement } from "@/domains/agreement/entities/agreement";
import { useAuth } from "@/lib/auth/auth-context";
import { formatSol } from "@/lib/format";
import { toast } from "sonner";
import { CheckCircle, Clock, ArrowLeft, AlertTriangle } from "lucide-react";

type Props = {
  params: Promise<{ dealId: string }>;
};

function formatPayment(amount: string, mint: string | null): string {
  const lamports = BigInt(amount);
  if (lamports === 0n) return "—";
  const sol = Number(lamports) / 1e9;
  return mint ? `${sol.toLocaleString()} tokens` : formatSol(Number(lamports));
}

export default function DealDetailPage({ params }: Props) {
  const { dealId } = use(params);
  const t = useTranslations();
  const { user } = useAuth();
  const wallet = user?.walletAddress ?? "";

  const [deal, setDeal] = useState<Agreement | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadDeal = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const d = await agreementRepository.getById(dealId);
      setDeal(d);
      setLoadState("ready");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load deal");
      setDeal(null);
      setLoadState("error");
    }
  }, [dealId]);

  useEffect(() => {
    void loadDeal();
  }, [loadDeal]);

  if (loadState === "loading" && !deal) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error" || !deal) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/deals">
            <ArrowLeft className="mr-1 size-4" />
            {t("deal.detail.backToDeals")}
          </Link>
        </Button>
        <ErrorState
          title={t("deal.detail.title")}
          description={loadError ?? `No deal matches id ${dealId}.`}
          onRetry={() => void loadDeal()}
        />
      </div>
    );
  }

  const typeLabel = AGREEMENT_TYPE_LABELS[deal.agreementType].en;
  const canAccept = deal.status === "proposed" && deal.partyB !== wallet;
  const canExecute = deal.status === "accepted_and_locked";

  async function handleAccept() {
    if (!deal || !wallet) return;
    setActionLoading(true);
    try {
      const updated = await agreementRepository.accept(deal.agreementId, wallet);
      setDeal(updated);
      toast.success(t("deal.detail.accept"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Accept failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleExecute() {
    if (!deal) return;
    setActionLoading(true);
    try {
      const updated = await agreementRepository.execute(deal.agreementId);
      setDeal(updated);
      toast.success(t("deal.detail.execute"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Execute failed");
    } finally {
      setActionLoading(false);
    }
  }

  const steps = [
    { label: t("deal.detail.created"), done: true, date: deal.createdAt },
    { label: t("deal.detail.accepted"), done: deal.status !== "proposed", date: deal.status !== "proposed" ? deal.updatedAt : null },
    { label: t("deal.detail.executed"), done: deal.status === "executed", date: deal.status === "executed" ? deal.updatedAt : null },
  ];

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/deals">
          <ArrowLeft className="mr-1 size-4" />
          {t("deal.detail.backToDeals")}
        </Link>
      </Button>

      <PageHeader title={deal.agreementId} />

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="text-base">{t("deal.detail.type")}</CardTitle></CardHeader>
          <CardContent>
            <Badge variant="outline">{typeLabel}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">{t("deal.detail.status")}</CardTitle></CardHeader>
          <CardContent>
            <DealStatusBadge status={deal.status} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">{t("deal.detail.expires")}</CardTitle></CardHeader>
          <CardContent className="space-y-1">
            <Countdown deadline={deal.expirationTime} />
            <p className="text-xs text-muted-foreground">
              {new Date(deal.expirationTime).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Parties */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">{t("deal.detail.partyA")}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="break-all">{deal.partyA}</span>
              <CopyButton text={deal.partyA} />
            </div>
            {deal.partyA === wallet && (
              <Badge variant="secondary" className="text-xs">You</Badge>
            )}
            {deal.assetA && (
              <div className="text-sm">
                <span className="text-muted-foreground">{t("deal.detail.asset")}: </span>
                <Link href={`/assets/${deal.assetA}`} className="text-primary hover:underline">
                  {deal.assetA}
                </Link>
              </div>
            )}
            {BigInt(deal.paymentA.amount) > 0n && (
              <div className="text-sm">
                <span className="text-muted-foreground">{t("deal.detail.payment")}: </span>
                <span className="text-solana font-medium">{formatPayment(deal.paymentA.amount, deal.paymentA.mint)}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">{t("deal.detail.partyB")}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {deal.partyB ? (
              <>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="break-all">{deal.partyB}</span>
                  <CopyButton text={deal.partyB} />
                </div>
                {deal.partyB === wallet && (
                  <Badge variant="secondary" className="text-xs">You</Badge>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                {t("deal.detail.openOffer")}
              </p>
            )}
            {deal.assetB && (
              <div className="text-sm">
                <span className="text-muted-foreground">{t("deal.detail.asset")}: </span>
                <Link href={`/assets/${deal.assetB}`} className="text-primary hover:underline">
                  {deal.assetB}
                </Link>
              </div>
            )}
            {BigInt(deal.paymentB.amount) > 0n && (
              <div className="text-sm">
                <span className="text-muted-foreground">{t("deal.detail.payment")}: </span>
                <span className="text-solana font-medium">{formatPayment(deal.paymentB.amount, deal.paymentB.mint)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader><CardTitle className="text-base">{t("deal.detail.timeline")}</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center gap-3 flex-1">
                <div className={`flex size-8 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-success/10" : "bg-muted"}`}>
                  {s.done ? (
                    <CheckCircle className="size-4 text-success" />
                  ) : (
                    <Clock className="size-4 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <p className={`text-sm font-medium ${!s.done ? "text-muted-foreground" : ""}`}>{s.label}</p>
                  {s.date && (
                    <p className="text-xs text-muted-foreground">{new Date(s.date).toLocaleString()}</p>
                  )}
                </div>
                {i < steps.length - 1 && (
                  <div className={`hidden sm:block h-px flex-1 ${s.done ? "bg-success" : "bg-border"}`} />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {canAccept && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={actionLoading}>{t("deal.detail.accept")}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("deal.detail.accept")}</AlertDialogTitle>
                <AlertDialogDescription>
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-warning" />
                    {t("deal.detail.acceptWarning")}
                  </span>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction disabled={actionLoading} onClick={handleAccept}>
                  {t("common.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {canExecute && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={actionLoading}>{t("deal.detail.execute")}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("deal.detail.execute")}</AlertDialogTitle>
                <AlertDialogDescription>
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-destructive" />
                    {t("deal.detail.executeWarning")}
                  </span>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction disabled={actionLoading} onClick={handleExecute}>
                  {t("common.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
