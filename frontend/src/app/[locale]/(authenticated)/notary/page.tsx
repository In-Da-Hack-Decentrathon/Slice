"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { CopyButton } from "@/components/ui/copy-button";
import { notaryRepository } from "@/domains/notary/repositories/notary.repository";
import type { NotaryDashboard, NotaryRound, LegalTask } from "@/domains/notary/entities/notary";
import { Scale, FileCheck, Vote, ChevronRight, Gavel } from "lucide-react";

export default function NotaryPage() {
  const t = useTranslations();
  const [dashboard, setDashboard] = useState<NotaryDashboard | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const data = await notaryRepository.getDashboard();
      setDashboard(data);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("common.error"));
      setLoadState("error");
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error") {
    return <ErrorState description={loadError ?? undefined} onRetry={() => void loadData()} />;
  }

  if (!dashboard) return null;

  const { rounds, legalTasks, recentRounds, recentTasks } = dashboard;

  return (
    <div className="space-y-6">
      <PageHeader title={t("notary.title")} />

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Scale}
          label={t("notary.totalRounds")}
          value={rounds?.total ?? 0}
        />
        <StatCard
          icon={Vote}
          label={t("notary.activeRounds")}
          value={rounds?.active ?? 0}
          highlight
        />
        <StatCard
          icon={FileCheck}
          label={t("notary.availableTasks")}
          value={legalTasks?.available ?? 0}
        />
        <StatCard
          icon={Gavel}
          label={t("notary.claimedTasks")}
          value={legalTasks?.claimed ?? 0}
        />
      </div>

      {/* Navigation */}
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/notary/ballots">
            {t("notary.ballots")}
            <ChevronRight className="ml-1 size-4" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/notary/rounds">
            {t("nav.notaryRounds")}
            <ChevronRight className="ml-1 size-4" />
          </Link>
        </Button>
      </div>

      {/* Recent rounds */}
      {recentRounds && recentRounds.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("notary.recentRounds")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentRounds.slice(0, 5).map((round) => (
              <RoundRow key={`${round.assetId}-${round.roundType}`} round={round} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent legal tasks */}
      {recentTasks && recentTasks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("notary.recentTasks")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentTasks.slice(0, 5).map((task) => (
              <TaskRow key={task.assetId} task={task} />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: typeof Scale;
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <Icon className={`size-5 shrink-0 ${highlight ? "text-primary" : "text-muted-foreground"}`} />
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function RoundRow({ round }: { round: NotaryRound }) {
  return (
    <div className="flex items-center gap-3 rounded-md border p-3">
      <Badge variant={round.status === "active" ? "default" : "secondary"} className="text-xs">
        {round.roundType === 0 ? "PreCheck" : "PostCheck"}
      </Badge>
      <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
        {round.assetId.slice(0, 12)}...
      </span>
      <CopyButton text={round.assetId} />
      <Badge variant="outline" className="text-xs">{round.status}</Badge>
      <span className="text-xs text-muted-foreground">
        {round.acceptWeight}/{round.requiredVotes}
      </span>
    </div>
  );
}

function TaskRow({ task }: { task: LegalTask }) {
  return (
    <div className="flex items-center gap-3 rounded-md border p-3">
      <Badge
        variant={task.status === "available" ? "default" : task.status === "claimed" ? "secondary" : "outline"}
        className="text-xs"
      >
        {task.status}
      </Badge>
      <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
        {task.assetId.slice(0, 12)}...
      </span>
      <CopyButton text={task.assetId} />
      {task.lawyer && (
        <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
          {task.lawyer.slice(0, 6)}...
        </span>
      )}
      {task.deadline && (
        <span className="text-xs text-muted-foreground">
          {new Date(task.deadline).toLocaleDateString()}
        </span>
      )}
    </div>
  );
}
