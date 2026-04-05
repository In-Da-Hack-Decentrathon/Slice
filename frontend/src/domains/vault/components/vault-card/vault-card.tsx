"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Vault } from "../../entities/vault";

interface VaultCardProps {
  vault: Vault;
}

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  buyout_proposed: "secondary",
  dissolved: "destructive",
};

export function VaultCard({ vault }: VaultCardProps) {
  const t = useTranslations("vault");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono truncate">
            {vault.assetId}
          </CardTitle>
          <Badge variant={statusVariant[vault.status] ?? "default"}>
            {t(`status.${vault.status}`)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("totalSupply")}</span>
          <span>{vault.totalSupply.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("tokenPrice")}</span>
          <span>{(vault.tokenPriceLamports / 1e9).toFixed(4)} SOL</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t("mint")}</span>
          <span className="font-mono text-xs truncate max-w-[180px]">{vault.fractionMint}</span>
        </div>
      </CardContent>
    </Card>
  );
}
