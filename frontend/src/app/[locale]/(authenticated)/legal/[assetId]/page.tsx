"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/lib/auth/auth-context";
import { PageHeader } from "@/components/ui/page-header";
import { LegalTaskCard } from "@/domains/notary/components/legal-task-card";
import { notaryRoundsRepository } from "@/domains/notary/repositories/notary-rounds.repository";
import type { LegalTask } from "@/domains/notary/entities/notary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function LegalTaskDetailPage() {
  const t = useTranslations("legal");
  const params = useParams<{ assetId: string }>();
  const { user } = useAuth();
  const [task, setTask] = useState<LegalTask | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [spvHash, setSpvHash] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  async function load() {
    try {
      const t = await notaryRoundsRepository.getLegalTask(params.assetId);
      setTask(t);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [params.assetId]);

  async function handleClaim() {
    if (!user) return;
    setActionLoading(true);
    try {
      await notaryRoundsRepository.claimLegalTask(params.assetId, {
        lawyer: user.walletAddress,
      });
      toast.success(t("claimSuccess"));
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("claimError"));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUpload() {
    if (!user || !spvHash) return;
    setActionLoading(true);
    try {
      await notaryRoundsRepository.uploadSpvDocs(params.assetId, {
        lawyer: user.walletAddress,
        spvDocumentHash: spvHash,
      });
      toast.success(t("uploadSuccess"));
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("uploadError"));
    } finally {
      setActionLoading(false);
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

  if (!task) {
    return <PageHeader title={t("notFound")} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("taskDetail")} description={params.assetId} />

      <LegalTaskCard task={task} />

      {task.status === "available" && (
        <Card>
          <CardHeader>
            <CardTitle>{t("claimTask")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">{t("claimHint")}</p>
            <Button onClick={handleClaim} disabled={actionLoading}>
              {actionLoading ? t("claiming") : t("claim")}
            </Button>
          </CardContent>
        </Card>
      )}

      {task.status === "claimed" && task.lawyer === user?.walletAddress && (
        <Card>
          <CardHeader>
            <CardTitle>{t("uploadSpv")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t("spvDocumentHash")}</Label>
              <Input
                value={spvHash}
                onChange={(e) => setSpvHash(e.target.value)}
                placeholder="0x..."
              />
            </div>
            <Button onClick={handleUpload} disabled={actionLoading || !spvHash}>
              {actionLoading ? t("uploading") : t("upload")}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
