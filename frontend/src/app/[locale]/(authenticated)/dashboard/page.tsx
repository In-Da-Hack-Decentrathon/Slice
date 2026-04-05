"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { format } from "date-fns";
import {
  Package,
  Clock,
  Handshake,
  CheckCircle2,
  Plus,
  ChevronRight,
  ClipboardCheck,
  BarChart3,
  FileCheck,
  Gavel,
  AlertCircle,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth/auth-context";
import { assetRepository } from "@/domains/asset/repositories/asset.repository";
import { agreementRepository } from "@/domains/agreement/repositories/agreement.repository";
import { appraisalRepository } from "@/domains/appraisal/repositories/appraisal.repository";
import { notaryRoundsRepository } from "@/domains/notary/repositories/notary-rounds.repository";
import type { Agreement } from "@/domains/agreement/entities/agreement";
import type { Asset } from "@/domains/asset/entities/asset";
import { DealStatusBadge } from "@/domains/agreement/components/deal-status-badge";
import { AssetStatusBadge } from "@/domains/asset/components/asset-status-badge";
import type { LucideIcon } from "lucide-react";

function isDealActive(d: Agreement): boolean {
  return d.status === "proposed" || d.status === "accepted_and_locked";
}

interface ActionItem {
  icon: LucideIcon;
  label: string;
  count: number;
  href: string;
  color: string;
}

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const { user, hasRole } = useAuth();
  const wallet = user?.walletAddress ?? "";
  const [myDeals, setMyDeals] = useState<Agreement[]>([]);
  const [myAssets, setMyAssets] = useState<Asset[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);

  const loadDeals = useCallback(async () => {
    if (!wallet) { setMyDeals([]); return; }
    try {
      const list = await agreementRepository.getByParty(wallet);
      setMyDeals(list);
    } catch { setMyDeals([]); }
  }, [wallet]);

  const loadAssets = useCallback(async () => {
    if (!wallet) { setMyAssets([]); return; }
    try {
      const list = await assetRepository.getByOwner(wallet);
      setMyAssets(list);
    } catch { setMyAssets([]); }
  }, [wallet]);

  const loadActionItems = useCallback(async () => {
    if (!wallet) { setActionItems([]); return; }
    const items: ActionItem[] = [];

    // Pending deals for everyone
    try {
      const deals = await agreementRepository.getByParty(wallet);
      const pending = deals.filter((d) => d.status === "proposed" && d.partyB === wallet);
      if (pending.length > 0) {
        items.push({ icon: Handshake, label: t("pendingDeals"), count: pending.length, href: "/deals", color: "text-warning" });
      }
    } catch {}

    // Verifier: pending reviews
    if (hasRole("verifier", "admin")) {
      try {
        const reviews = await assetRepository.getMyReviews(wallet);
        const pending = reviews.filter((r) => r.status === "pending");
        if (pending.length > 0) {
          items.push({ icon: ClipboardCheck, label: t("pendingReviews"), count: pending.length, href: "/assets/reviews", color: "text-primary" });
        }
      } catch {}
    }

    // Appraiser: open appraisal rounds
    if (hasRole("appraiser", "admin")) {
      try {
        const result = await appraisalRepository.listRounds({ status: "commit_phase", limit: 1 });
        if (result.pagination.total > 0) {
          items.push({ icon: BarChart3, label: t("openAppraisals"), count: result.pagination.total, href: "/appraisals", color: "text-solana" });
        }
      } catch {}
    }

    // Lawyer: available legal tasks
    if (hasRole("lawyer", "admin")) {
      try {
        const result = await notaryRoundsRepository.listLegalTasks({ status: "available", limit: 1 });
        if (result.pagination.total > 0) {
          items.push({ icon: FileCheck, label: t("legalTasks"), count: result.pagination.total, href: "/legal", color: "text-success" });
        }
      } catch {}
    }

    // Notary: active rounds
    if (hasRole("notary", "admin")) {
      try {
        const result = await notaryRoundsRepository.listRounds({ status: "active", limit: 1 });
        if (result.pagination.total > 0) {
          items.push({ icon: Gavel, label: t("notaryRounds"), count: result.pagination.total, href: "/notary/rounds", color: "text-destructive" });
        }
      } catch {}
    }

    setActionItems(items);
  }, [wallet, hasRole, t]);

  useEffect(() => {
    void loadDeals();
    void loadAssets();
    void loadActionItems();
  }, [loadDeals, loadAssets, loadActionItems]);

  const verifiedCount = myAssets.filter((a) => a.status === "verified").length;
  const pendingAssetCount = myAssets.filter((a) => a.status === "pending_verification").length;
  const activeDeals = myDeals.filter(isDealActive);
  const completedDeals = myDeals.filter((d) => d.status === "executed");

  const recentAssets = useMemo(
    () => [...myAssets].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 3),
    [myAssets],
  );
  const recentDeals = useMemo(
    () => [...myDeals].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 3),
    [myDeals],
  );

  const kpis = [
    { title: t("totalAssets"), value: String(myAssets.length), sub: t("verifiedOfTotal", { count: verifiedCount }), icon: Package, color: "text-primary" },
    { title: t("pendingVerifications"), value: String(pendingAssetCount), sub: t("pendingVerificationsSub"), icon: Clock, color: "text-warning" },
    { title: t("activeDeals"), value: String(activeDeals.length), sub: t("activeOfTotal", { total: myDeals.length }), icon: Handshake, color: "text-success" },
    { title: t("completedDeals"), value: String(completedDeals.length), sub: t("completedDealsSub"), icon: CheckCircle2, color: "text-solana" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("welcome")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Action Items — shown at the top when there's stuff to do */}
      {actionItems.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="size-4 text-primary" />
              {t("actionItems")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-0 divide-y divide-border p-0">
            {actionItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-6 py-3 transition-colors hover:bg-primary/10"
              >
                <item.icon className={`size-4 ${item.color}`} />
                <span className="flex-1 text-sm">{item.label}</span>
                <Badge variant="secondary" className="font-mono">
                  {item.count}
                </Badge>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ title, value, sub, icon: Icon, color }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
              <Icon className={`size-4 ${color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value}</div>
              <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent items */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">{t("recentAssets")}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/assets" className="gap-1 text-muted-foreground">
                {t("viewAll")}
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-0 divide-y divide-border p-0">
            {recentAssets.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">{t("noRecentAssets")}</p>
            ) : (
              recentAssets.map((asset) => (
                <RecentAssetRow key={asset.assetId} asset={asset} />
              ))
            )}
            <div className="p-4">
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/assets/create">
                  <Plus className="size-4" />
                  {t("createAsset")}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">{t("recentDeals")}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/deals" className="gap-1 text-muted-foreground">
                {t("viewAll")}
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-0 divide-y divide-border p-0">
            {recentDeals.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">{t("noRecentDeals")}</p>
            ) : (
              recentDeals.map((deal) => <RecentDealRow key={deal.agreementId} deal={deal} />)
            )}
            <div className="p-4">
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/deals/create">
                  <Plus className="size-4" />
                  {t("createDeal")}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("quickActions")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/assets/create">
              <Plus data-icon="inline-start" />
              {t("createAsset")}
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/deals/create">
              <Plus data-icon="inline-start" />
              {t("createDeal")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function RecentAssetRow({ asset }: { asset: Asset }) {
  return (
    <Link
      href={`/assets/${asset.assetId}`}
      className="flex items-center gap-3 px-6 py-4 transition-colors hover:bg-muted/50"
    >
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{asset.assetId}</div>
        <div className="truncate text-xs text-muted-foreground">{asset.description}</div>
      </div>
      <AssetStatusBadge status={asset.status} />
    </Link>
  );
}

function RecentDealRow({ deal }: { deal: Agreement }) {
  const tDeal = useTranslations("deal");
  const typeLabel = tDeal(`type.${deal.agreementType}`);
  const updated = format(new Date(deal.updatedAt), "MMM d");

  return (
    <Link
      href={`/deals/${deal.agreementId}`}
      className="flex items-center gap-3 px-6 py-4 transition-colors hover:bg-muted/50"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{deal.agreementId}</span>
          <Badge variant="outline" className="text-xs font-normal">
            {typeLabel}
          </Badge>
        </div>
        <div className="text-xs text-muted-foreground">{updated}</div>
      </div>
      <DealStatusBadge status={deal.status} />
    </Link>
  );
}
