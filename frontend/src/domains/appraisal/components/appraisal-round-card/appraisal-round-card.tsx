"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AppraisalRound } from "../../entities/appraisal";

interface AppraisalRoundCardProps {
  round: AppraisalRound;
}

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  commit_phase: "default",
  reveal_phase: "secondary",
  finalized: "outline",
  failed: "destructive",
};

export function AppraisalRoundCard({ round }: AppraisalRoundCardProps) {
  const t = useTranslations("appraisal");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono truncate">
            {round.assetId}
          </CardTitle>
          <Badge variant={statusVariant[round.status] ?? "default"}>
            {t(`status.${round.status}`)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("required")}</span>
          <span>{round.requiredAppraisals}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("commitDeadline")}</span>
          <span>{new Date(round.commitDeadline).toLocaleDateString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("revealDeadline")}</span>
          <span>{new Date(round.revealDeadline).toLocaleDateString()}</span>
        </div>
        {round.medianPrice != null && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("medianPrice")}</span>
            <span className="font-medium">
              {(round.medianPrice / 1e9).toFixed(2)} SOL
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
