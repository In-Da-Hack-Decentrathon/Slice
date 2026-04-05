"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { notaryRepository } from "@/domains/notary/repositories/notary.repository";
import type { Ballot } from "@/domains/notary/entities/notary";
import { Vote } from "lucide-react";
import { format } from "date-fns";

type Filter = "all" | "active" | "closed";

export default function BallotsPage() {
  const t = useTranslations();
  const [filter, setFilter] = useState<Filter>("active");
  const [ballots, setBallots] = useState<Ballot[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadBallots = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const list = await notaryRepository.listBallots(filter);
      setBallots(list);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load ballots");
      setLoadState("error");
    }
  }, [filter]);

  useEffect(() => {
    void loadBallots();
  }, [loadBallots]);

  return (
    <div className="space-y-6">
      <PageHeader title={t("notary.ballots")} />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="active">{t("notary.active")}</TabsTrigger>
          <TabsTrigger value="closed">{t("notary.closed")}</TabsTrigger>
          <TabsTrigger value="all">{t("notary.all")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {loadState === "loading" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      )}

      {loadState === "error" && (
        <ErrorState description={loadError ?? undefined} onRetry={() => void loadBallots()} />
      )}

      {loadState === "idle" && ballots.length === 0 && (
        <EmptyState
          icon={Vote}
          title={t("notary.empty")}
          description={t("notary.emptyDescription")}
        />
      )}

      {loadState === "idle" && ballots.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ballots.map((ballot) => (
            <BallotCard key={ballot.id} ballot={ballot} />
          ))}
        </div>
      )}
    </div>
  );
}

function BallotCard({ ballot }: { ballot: Ballot }) {
  const t = useTranslations("notary");

  return (
    <Link href={`/notary/ballots/${ballot.id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">{ballot.title}</CardTitle>
            <Badge variant={ballot.state === "active" ? "default" : "secondary"}>
              {ballot.state === "active" ? t("active") : t("closed")}
            </Badge>
          </div>
          <CardDescription className="text-xs line-clamp-2">{ballot.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Votes: {ballot.totalVotes}</span>
            <span>
              {ballot.state === "active"
                ? `Closes: ${format(new Date(ballot.closesAt), "MMM d, yyyy")}`
                : `Closed: ${ballot.closedAt ? format(new Date(ballot.closedAt), "MMM d, yyyy") : "—"}`}
            </span>
          </div>
          {ballot.state === "closed" && ballot.forCount !== undefined && (
            <div className="mt-2 flex gap-3 text-xs">
              <span className="text-success">{t("voteFor")}: {ballot.forCount}</span>
              <span className="text-destructive">{t("voteAgainst")}: {ballot.againstCount}</span>
              <span className="text-muted-foreground">{t("voteAbstain")}: {ballot.abstainCount}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
