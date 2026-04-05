"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyButton } from "@/components/ui/copy-button";
import { ErrorState } from "@/components/ui/error-state";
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
import { transferRepository } from "@/domains/execution/repositories/transfer.repository";
import type { ActiveTransfer } from "@/domains/execution/repositories/transfer.repository";
import type { AgreementVote } from "@/domains/agreement/entities/agreement";
import { useAuth } from "@/lib/auth/auth-context";
import { toast } from "sonner";
import { format } from "date-fns";
import { CheckCircle, XCircle, ShieldAlert, Gavel } from "lucide-react";

type Props = {
  params: Promise<{ transferId: string }>;
};

export default function TransferDetailPage({ params }: Props) {
  const { transferId } = use(params);
  const t = useTranslations();
  const { user } = useAuth();
  const [transfer, setTransfer] = useState<ActiveTransfer | null>(null);
  const [votes, setVotes] = useState<AgreementVote[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const wallet = user?.walletAddress ?? null;

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const [activeList, voteList] = await Promise.all([
        transferRepository.listActive(),
        transferRepository.listVotes(transferId),
      ]);
      const found = activeList.find((t) => t.agreementId === transferId) ?? null;
      setTransfer(found);
      setVotes(voteList);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load transfer");
      setLoadState("error");
    }
  }, [transferId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleVote(approve: boolean) {
    if (!wallet) return;
    setActionLoading(true);
    try {
      await transferRepository.vote(transferId, wallet, approve);
      toast.success(t("transfer.voted"));
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Vote failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleVeto() {
    if (!wallet) return;
    setActionLoading(true);
    try {
      await transferRepository.veto(transferId, wallet);
      toast.success(t("transfer.vetoed"));
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Veto failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleResolve() {
    setActionLoading(true);
    try {
      await transferRepository.resolve(transferId);
      toast.success(t("transfer.resolved"));
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Resolve failed");
    } finally {
      setActionLoading(false);
    }
  }

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error") {
    return <ErrorState description={loadError ?? undefined} onRetry={() => void loadData()} />;
  }

  if (!transfer) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Transfer not found: {transferId}</p>
      </div>
    );
  }

  const totalVotes = transfer.approvalCount + transfer.rejectionCount;
  const progressPercent = transfer.minVoters > 0 ? (totalVotes / transfer.minVoters) * 100 : 0;
  const isOwner = wallet === transfer.assetOwner;
  const hasVoted = votes.some((v) => v.voter === wallet);
  const canVeto = isOwner && transfer.reason === "incapacitation";

  return (
    <div className="space-y-6">
      <PageHeader title={`${t("transfer.detail")}: ${transferId}`} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("transfer.reason")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge
              variant={transfer.reason === "court_order" ? "destructive" : "secondary"}
              className="text-sm"
            >
              {transfer.reason === "court_order"
                ? t("transfer.courtOrder")
                : t("transfer.incapacitation")}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("transfer.votingEnds")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{format(new Date(transfer.votingEnd), "PPpp")}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Parties</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <span className="text-xs text-muted-foreground">{t("transfer.assetOwner")}</span>
            <div className="flex items-center gap-2 font-mono text-sm">
              <span className="break-all">{transfer.assetOwner}</span>
              <CopyButton text={transfer.assetOwner} />
            </div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">{t("transfer.proposedRecipient")}</span>
            <div className="flex items-center gap-2 font-mono text-sm">
              <span className="break-all">{transfer.proposedRecipient}</span>
              <CopyButton text={transfer.proposedRecipient} />
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            Asset: <span className="font-mono">{transfer.assetId}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("transfer.votes")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between text-sm">
            <span>{t("transfer.minVoters")}: {transfer.minVoters}</span>
            <span className="text-success">{t("transfer.approvals")}: {transfer.approvalCount}</span>
            <span className="text-destructive">{t("transfer.rejections")}: {transfer.rejectionCount}</span>
          </div>
          <Progress value={progressPercent} className="h-2" />

          {votes.length > 0 ? (
            <div className="space-y-2 pt-2">
              {votes.map((vote) => (
                <div
                  key={vote.voter}
                  className="flex items-center justify-between rounded-md border p-2 text-sm"
                >
                  <span className="font-mono text-xs">{vote.voter.slice(0, 12)}...</span>
                  <div className="flex items-center gap-1.5">
                    {vote.approve ? (
                      <CheckCircle className="size-4 text-success" />
                    ) : (
                      <XCircle className="size-4 text-destructive" />
                    )}
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(vote.votedAt), "MMM d HH:mm")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("transfer.noVotes")}</p>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {wallet && !isOwner && !hasVoted && (
          <>
            <Button
              onClick={() => handleVote(true)}
              disabled={actionLoading}
              className="gap-2"
            >
              <CheckCircle className="size-4" />
              {t("transfer.voteApprove")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleVote(false)}
              disabled={actionLoading}
              className="gap-2"
            >
              <XCircle className="size-4" />
              {t("transfer.voteReject")}
            </Button>
          </>
        )}

        {canVeto && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={actionLoading} className="gap-2">
                <ShieldAlert className="size-4" />
                {t("transfer.veto")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("transfer.veto")}</AlertDialogTitle>
                <AlertDialogDescription>
                  This will cancel the forced transfer and return the asset. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction onClick={handleVeto}>
                  {t("common.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="secondary" disabled={actionLoading} className="gap-2">
              <Gavel className="size-4" />
              {t("transfer.resolve")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("transfer.resolve")}</AlertDialogTitle>
              <AlertDialogDescription>
                This will finalize the voting and execute or revert the transfer based on results.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={handleResolve}>
                {t("common.confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
