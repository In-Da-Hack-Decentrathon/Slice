"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { BuyoutCard } from "@/domains/auction/components/buyout-card";
import { auctionRepository } from "@/domains/auction/repositories/auction.repository";
import { useAuth } from "@/lib/auth/auth-context";
import type { BuyoutAuction } from "@/domains/auction/entities/auction";
import { toast } from "sonner";
import { ThumbsUp, ThumbsDown } from "lucide-react";

type Props = {
  params: Promise<{ assetId: string; buyoutId: string }>;
};

export default function BuyoutDetailPage({ params }: Props) {
  const { assetId, buyoutId } = use(params);
  const t = useTranslations("auction");
  const { user } = useAuth();
  const [buyout, setBuyout] = useState<BuyoutAuction | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const data = await auctionRepository.getBuyout(assetId, buyoutId);
      setBuyout(data);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load buyout");
      setLoadState("error");
    }
  }, [assetId, buyoutId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleVote(approve: boolean) {
    if (!user) return;
    setVoting(true);
    try {
      await auctionRepository.voteBuyout(assetId, buyoutId, {
        voter: user.walletAddress,
        approve,
      });
      toast.success("Vote submitted");
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Vote failed");
    } finally {
      setVoting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error") {
    return <ErrorState description={loadError ?? undefined} onRetry={() => void loadData()} />;
  }

  if (!buyout) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Buyout not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={`${t("buyoutProposal")}: ${buyoutId}`} />

      <BuyoutCard buyout={buyout} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Asset</span>
            <span className="font-mono">{buyout.assetId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Proposer</span>
            <span className="font-mono text-xs">{buyout.proposer.slice(0, 12)}...</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("offerPerToken")}</span>
            <span>{(buyout.offerPerToken / 1e9).toFixed(4)} SOL</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("voteDeadline")}</span>
            <span>{new Date(buyout.voteDeadline).toLocaleString()}</span>
          </div>
        </CardContent>
      </Card>

      {buyout.status === "proposed" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cast Your Vote</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button
              onClick={() => handleVote(true)}
              disabled={voting}
              className="flex-1 gap-2"
            >
              <ThumbsUp className="size-4" />
              Approve
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleVote(false)}
              disabled={voting}
              className="flex-1 gap-2"
            >
              <ThumbsDown className="size-4" />
              Reject
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
