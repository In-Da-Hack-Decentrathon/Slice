"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth/auth-context";
import { PageHeader } from "@/components/ui/page-header";
import { NotaryRoundCard } from "@/domains/notary/components/notary-round-card";
import { notaryRoundsRepository } from "@/domains/notary/repositories/notary-rounds.repository";
import type { NotaryRound, NotaryRoundType } from "@/domains/notary/entities/notary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function NotaryRoundDetailPage() {
  const t = useTranslations("notaryRounds");
  const params = useParams<{ assetId: string; roundType: string }>();
  const { user } = useAuth();
  const [round, setRound] = useState<NotaryRound | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [docHash, setDocHash] = useState("");
  const [voteLoading, setVoteLoading] = useState(false);

  const roundType = parseInt(params.roundType, 10) as NotaryRoundType;

  async function load() {
    try {
      const r = await notaryRoundsRepository.getRound(params.assetId, roundType);
      setRound(r);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [params.assetId, params.roundType]);

  async function handleVote(isValid: boolean) {
    if (!user) return;
    setVoteLoading(true);
    try {
      await notaryRoundsRepository.castVote(params.assetId, {
        roundType,
        notary: user.walletAddress,
        isValid,
        documentHash: docHash || "0x",
      });
      toast.success(t("voteSuccess"));
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("voteError"));
    } finally {
      setVoteLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!round) {
    return <PageHeader title={t("notFound")} />;
  }

  const roundLabel = roundType === 0 ? t("preCheck") : t("postCheck");

  return (
    <div className="space-y-6">
      <PageHeader title={`${roundLabel} — ${params.assetId}`} />

      <NotaryRoundCard round={round} />

      {round.status === "active" && (
        <Card>
          <CardHeader>
            <CardTitle>{t("castVote")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t("documentHash")}</Label>
              <Input
                value={docHash}
                onChange={(e) => setDocHash(e.target.value)}
                placeholder="0x..."
              />
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => handleVote(true)}
                disabled={voteLoading}
              >
                {t("approve")}
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleVote(false)}
                disabled={voteLoading}
              >
                {t("reject")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
