"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { NotaryRound } from "../../entities/notary";

interface NotaryRoundCardProps {
  round: NotaryRound;
}

export function NotaryRoundCard({ round }: NotaryRoundCardProps) {
  const t = useTranslations("notaryRounds");
  const quorumPct = round.quorumBps / 100;
  const progressPct = round.totalWeight > 0
    ? (round.acceptWeight / round.totalWeight) * 100
    : 0;
  const roundLabel = round.roundType === 0 ? t("preCheck") : t("postCheck");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono truncate">
            {round.assetId}
          </CardTitle>
          <Badge variant="secondary">{roundLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("status")}</span>
          <span>{round.status}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("requiredVotes")}</span>
          <span>{round.requiredVotes}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("deadline")}</span>
          <span>{new Date(round.deadline).toLocaleDateString()}</span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span>{t("quorumProgress")}</span>
            <span>{progressPct.toFixed(0)}% / {quorumPct}%</span>
          </div>
          <Progress value={progressPct} />
        </div>
      </CardContent>
    </Card>
  );
}
