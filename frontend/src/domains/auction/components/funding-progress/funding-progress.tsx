"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { FundingCampaign } from "../../entities/auction";
import { ImageIcon } from "lucide-react";

interface FundingProgressProps {
  campaign: FundingCampaign;
}

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  open: "default",
  funded: "outline",
  failed: "destructive",
  settled: "secondary",
  cancelled: "destructive",
};

export function FundingProgress({ campaign }: FundingProgressProps) {
  const t = useTranslations("auction");
  const pct = campaign.fundingTarget > 0
    ? (campaign.totalRaised / campaign.fundingTarget) * 100
    : 0;

  const asset = campaign.asset;
  const thumbnail = asset?.photos?.[0];
  const chars = Object.entries(asset?.characteristics ?? {}).slice(0, 3);

  return (
    <Card className="overflow-hidden transition-colors hover:border-primary/30">
      <div className="flex">
        {/* Asset thumbnail */}
        <div className="relative w-32 shrink-0 bg-muted sm:w-40">
          {thumbnail ? (
            <img src={thumbnail} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center">
              <ImageIcon className="size-8 text-muted-foreground/30" />
            </div>
          )}
          <Badge
            variant={statusVariant[campaign.status] ?? "default"}
            className="absolute right-1.5 top-1.5 text-xs"
          >
            {t(`campaignStatus.${campaign.status}`)}
          </Badge>
        </div>

        {/* Content */}
        <CardContent className="flex-1 space-y-2.5 p-4">
          {asset ? (
            <p className="line-clamp-2 text-sm font-medium leading-snug">
              {asset.description}
            </p>
          ) : (
            <p className="font-mono text-xs text-muted-foreground">{campaign.assetId}</p>
          )}

          {chars.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {chars.map(([k, v]) => (
                <span key={k} className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                  {v}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{t("raised")}</span>
              <span className="font-medium">
                {(campaign.totalRaised / 1e9).toFixed(2)} / {(campaign.fundingTarget / 1e9).toFixed(2)} SOL
              </span>
            </div>
            <Progress value={Math.min(pct, 100)} className="h-1.5" />
          </div>

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{t("endsAt")}</span>
            <span>{new Date(campaign.endTime).toLocaleDateString()}</span>
          </div>
        </CardContent>
      </div>
    </Card>
  );
}
