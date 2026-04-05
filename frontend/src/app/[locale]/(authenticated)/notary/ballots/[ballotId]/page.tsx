"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { notaryRepository } from "@/domains/notary/repositories/notary.repository";
import type { Ballot, VoteChoice } from "@/domains/notary/entities/notary";
import { toast } from "sonner";
import { format } from "date-fns";
import { ThumbsUp, ThumbsDown, MinusCircle } from "lucide-react";

type Props = {
  params: Promise<{ ballotId: string }>;
};

export default function BallotDetailPage({ params }: Props) {
  const { ballotId } = use(params);
  const t = useTranslations();
  const [ballot, setBallot] = useState<Ballot | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [voteLoading, setVoteLoading] = useState(false);

  const loadBallot = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const data = await notaryRepository.getBallot(ballotId);
      setBallot(data);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load ballot");
      setLoadState("error");
    }
  }, [ballotId]);

  useEffect(() => {
    void loadBallot();
  }, [loadBallot]);

  async function handleVote(choice: VoteChoice) {
    setVoteLoading(true);
    try {
      await notaryRepository.castVote(ballotId, choice);
      toast.success(t("notary.voted"));
      void loadBallot();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Vote failed");
    } finally {
      setVoteLoading(false);
    }
  }

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error") {
    return <ErrorState description={loadError ?? undefined} onRetry={() => void loadBallot()} />;
  }

  if (!ballot) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Ballot not found: {ballotId}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={ballot.title} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={ballot.state === "active" ? "default" : "secondary"}>
              {ballot.state === "active" ? t("notary.active") : t("notary.closed")}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {ballot.state === "active" ? "Closes" : "Closed"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {ballot.state === "active"
                ? format(new Date(ballot.closesAt), "PPpp")
                : ballot.closedAt
                  ? format(new Date(ballot.closedAt), "PPpp")
                  : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm whitespace-pre-wrap">{ballot.description}</p>
        </CardContent>
      </Card>

      {ballot.state === "closed" && ballot.forCount !== undefined && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-6 text-sm">
              <div className="flex items-center gap-2">
                <ThumbsUp className="size-4 text-success" />
                <span>{t("notary.voteFor")}: {ballot.forCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <ThumbsDown className="size-4 text-destructive" />
                <span>{t("notary.voteAgainst")}: {ballot.againstCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <MinusCircle className="size-4 text-muted-foreground" />
                <span>{t("notary.voteAbstain")}: {ballot.abstainCount}</span>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Total votes: {ballot.totalVotes}
            </p>
          </CardContent>
        </Card>
      )}

      {ballot.state === "active" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("notary.castVote")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            <Button
              onClick={() => handleVote("for")}
              disabled={voteLoading}
              className="gap-2"
            >
              <ThumbsUp className="size-4" />
              {t("notary.voteFor")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleVote("against")}
              disabled={voteLoading}
              className="gap-2"
            >
              <ThumbsDown className="size-4" />
              {t("notary.voteAgainst")}
            </Button>
            <Button
              variant="outline"
              onClick={() => handleVote("abstain")}
              disabled={voteLoading}
              className="gap-2"
            >
              <MinusCircle className="size-4" />
              {t("notary.voteAbstain")}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
