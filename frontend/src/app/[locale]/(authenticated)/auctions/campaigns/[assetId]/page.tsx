"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { CopyButton } from "@/components/ui/copy-button";
import { FundingProgress } from "@/domains/auction/components/funding-progress";
import { auctionRepository } from "@/domains/auction/repositories/auction.repository";
import { useAuth } from "@/lib/auth/auth-context";
import type { FundingCampaign, InvestorDeposit } from "@/domains/auction/entities/auction";
import { toast } from "sonner";
import { ArrowLeft, TrendingUp, Wallet } from "lucide-react";

type Props = {
  params: Promise<{ assetId: string }>;
};

export default function CampaignDetailPage({ params }: Props) {
  const { assetId } = use(params);
  const t = useTranslations("auction");
  const tc = useTranslations("common");
  const { user } = useAuth();
  const [campaign, setCampaign] = useState<FundingCampaign | null>(null);
  const [investors, setInvestors] = useState<InvestorDeposit[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [investing, setInvesting] = useState(false);

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const [campaignData, investorData] = await Promise.allSettled([
        auctionRepository.getCampaign(assetId),
        auctionRepository.listInvestors(assetId),
      ]);
      if (campaignData.status === "fulfilled") {
        setCampaign(campaignData.value);
      } else {
        throw new Error(tc("error"));
      }
      if (investorData.status === "fulfilled") {
        setInvestors(investorData.value);
      }
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : tc("error"));
      setLoadState("error");
    }
  }, [assetId, tc]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleInvest() {
    if (!user || !amount) return;
    setInvesting(true);
    try {
      const lamports = Math.floor(Number(amount) * 1e9);
      await auctionRepository.invest(assetId, {
        investor: user.walletAddress,
        amount: lamports,
      });
      toast.success(t("investSubmitted"));
      setAmount("");
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("investFailed"));
    } finally {
      setInvesting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/auctions">
            <ArrowLeft className="mr-1 size-4" />
            {tc("back")}
          </Link>
        </Button>
        <ErrorState description={loadError ?? undefined} onRetry={() => void loadData()} />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/auctions">
            <ArrowLeft className="mr-1 size-4" />
            {tc("back")}
          </Link>
        </Button>
        <div className="py-12 text-center">
          <p className="text-muted-foreground">{tc("noResults")}</p>
        </div>
      </div>
    );
  }

  const pct = campaign.fundingTarget > 0
    ? Math.round((campaign.totalRaised / campaign.fundingTarget) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/auctions">
          <ArrowLeft className="mr-1 size-4" />
          {tc("back")}
        </Link>
      </Button>

      <PageHeader title={t("fundingCampaign")} />

      <FundingProgress campaign={campaign} />

      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="text-4xl font-bold">{pct}%</div>
            <p className="mt-1 text-sm text-muted-foreground">
              {(campaign.totalRaised / 1e9).toFixed(2)} / {(campaign.fundingTarget / 1e9).toFixed(2)} SOL
            </p>
            <p className="text-xs text-muted-foreground">
              {t("endTime")}: {new Date(campaign.endTime).toLocaleDateString()}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Invest form */}
      {campaign.status === "open" && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base">{t("invest")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">{t("investAmount")}</Label>
              <Input
                id="amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1.0"
                step="0.01"
                min="0"
              />
            </div>
            <Button
              className="w-full"
              onClick={handleInvest}
              disabled={investing || !amount || Number(amount) <= 0}
            >
              {investing ? tc("loading") : t("invest")}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Investor Activity */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="size-4 text-primary" />
            <CardTitle className="text-base">{t("investorActivity")}</CardTitle>
            <Badge variant="secondary" className="ml-auto">{investors.length}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {investors.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noInvestors")}</p>
          ) : (
            <div className="space-y-2">
              {investors.map((inv, i) => (
                <div key={i} className="flex items-center gap-3 rounded-md border p-3">
                  <Wallet className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-mono text-xs">
                        {inv.investor.slice(0, 8)}...{inv.investor.slice(-4)}
                      </span>
                      <CopyButton text={inv.investor} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(inv.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-sm">
                    {(inv.amount / 1e9).toFixed(2)} SOL
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
