"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { LegalTask } from "../../entities/notary";

interface LegalTaskCardProps {
  task: LegalTask;
}

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  available: "default",
  claimed: "secondary",
  completed: "outline",
  expired: "destructive",
};

export function LegalTaskCard({ task }: LegalTaskCardProps) {
  const t = useTranslations("legal");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono truncate">
            {task.assetId}
          </CardTitle>
          <Badge variant={statusVariant[task.status] ?? "default"}>
            {t(`status.${task.status}`)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {task.lawyer && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("lawyer")}</span>
            <span className="font-mono text-xs truncate max-w-[200px]">{task.lawyer}</span>
          </div>
        )}
        {task.deadline && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("deadline")}</span>
            <span>{new Date(task.deadline).toLocaleDateString()}</span>
          </div>
        )}
        {task.spvDocumentHash && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("spvHash")}</span>
            <span className="font-mono text-xs truncate max-w-[200px]">{task.spvDocumentHash}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
