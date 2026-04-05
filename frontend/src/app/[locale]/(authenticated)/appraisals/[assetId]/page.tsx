"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth/auth-context";
import { PageHeader } from "@/components/ui/page-header";
import { AppraisalRoundCard } from "@/domains/appraisal/components/appraisal-round-card";
import { AppraisalCommitForm } from "@/domains/appraisal/components/appraisal-commit-form";
import { AppraisalRevealForm } from "@/domains/appraisal/components/appraisal-reveal-form";
import { appraisalRepository } from "@/domains/appraisal/repositories/appraisal.repository";
import type { AppraisalRound, AppraisalCommit } from "@/domains/appraisal/entities/appraisal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function AppraisalDetailPage() {
  const t = useTranslations("appraisal");
  const params = useParams<{ assetId: string }>();
  const { user } = useAuth();
  const [round, setRound] = useState<AppraisalRound | null>(null);
  const [commits, setCommits] = useState<AppraisalCommit[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function load() {
    try {
      const [r, c] = await Promise.all([
        appraisalRepository.getRound(params.assetId),
        appraisalRepository.getCommits(params.assetId),
      ]);
      setRound(r);
      setCommits(c);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [params.assetId]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!round) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("roundNotFound")} />
      </div>
    );
  }

  const walletAddress = user?.walletAddress ?? "";
  const myCommit = commits.find((c) => c.appraiser === walletAddress);
  const showCommitForm = round.status === "commit_phase" && !myCommit;
  const showRevealForm = round.status === "reveal_phase" && myCommit && !myCommit.revealed;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("roundDetail")}
        description={params.assetId}
      />

      <AppraisalRoundCard round={round} />

      {/* Commits list */}
      <Card>
        <CardHeader>
          <CardTitle>{t("commits")} ({commits.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {commits.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noCommits")}</p>
          ) : (
            <div className="space-y-2">
              {commits.map((commit) => (
                <div
                  key={commit.appraiser}
                  className="flex items-center justify-between rounded-md border p-3 text-sm"
                >
                  <span className="font-mono text-xs truncate max-w-[200px]">
                    {commit.appraiser}
                  </span>
                  <span className="text-muted-foreground">
                    {commit.revealed
                      ? `${(commit.revealedPrice! / 1e9).toFixed(2)} SOL`
                      : t("hidden")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action forms */}
      {showCommitForm && (
        <Card>
          <CardHeader>
            <CardTitle>{t("submitCommit")}</CardTitle>
          </CardHeader>
          <CardContent>
            <AppraisalCommitForm
              assetId={params.assetId}
              appraiserWallet={walletAddress}
              onSuccess={load}
            />
          </CardContent>
        </Card>
      )}

      {showRevealForm && (
        <Card>
          <CardHeader>
            <CardTitle>{t("submitReveal")}</CardTitle>
          </CardHeader>
          <CardContent>
            <AppraisalRevealForm
              assetId={params.assetId}
              appraiserWallet={walletAddress}
              onSuccess={load}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
