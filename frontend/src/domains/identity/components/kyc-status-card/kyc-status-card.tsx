"use client";

import { CheckCircle, Clock, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import type { KycAttestation } from "@/domains/identity/entities/user";

interface KycStatusCardProps {
  attestation: KycAttestation | null;
}

export function KycStatusCard({ attestation }: KycStatusCardProps) {
  const t = useTranslations("kyc");

  if (!attestation) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center gap-3">
          <XCircle className="size-5 text-muted-foreground" />
          <CardTitle className="text-base">{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <StatusBadge variant="expired">{t("notStarted")}</StatusBadge>
        </CardContent>
      </Card>
    );
  }

  const isValid = attestation.isValid;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-3">
        {isValid ? (
          <CheckCircle className="size-5 text-success" />
        ) : (
          <Clock className="size-5 text-warning" />
        )}
        <CardTitle className="text-base">{t("title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <StatusBadge variant={isValid ? "success" : "pending"}>
          {isValid ? t("verified") : t("pending")}
        </StatusBadge>
        {attestation.expiresAt && (
          <p className="text-xs text-muted-foreground">
            {t("expiration")}: {new Date(attestation.expiresAt).toLocaleDateString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
