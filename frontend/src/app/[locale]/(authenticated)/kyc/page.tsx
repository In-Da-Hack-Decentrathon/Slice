"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { KycStatusCard } from "@/domains/identity/components/kyc-status-card";
import { kycRepository } from "@/domains/identity/repositories/kyc.repository";
import { complianceRepository } from "@/domains/identity/repositories/compliance.repository";
import { useAuth } from "@/lib/auth/auth-context";
import type { KycProvider, KycAttestation } from "@/domains/identity/entities/user";
import type { ComplianceDisclosure } from "@/domains/identity/repositories/compliance.repository";
import { Shield, Lock, AlertTriangle } from "lucide-react";

export default function KycPage() {
  const t = useTranslations();
  const router = useRouter();
  const { user } = useAuth();
  const [providers, setProviders] = useState<KycProvider[]>([]);
  const [attestation, setAttestation] = useState<KycAttestation | null>(null);
  const [disclosures, setDisclosures] = useState<ComplianceDisclosure[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const wallet = user?.walletAddress ?? null;

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [providerList, complianceConfig] = await Promise.all([
        kycRepository.getProviders(),
        complianceRepository.getConfig(),
      ]);
      setProviders(providerList);
      setDisclosures(complianceConfig.disclosures);

      if (wallet) {
        try {
          const attestations = await kycRepository.getAttestations(wallet);
          setAttestation(attestations.length > 0 ? attestations[0]! : null);
        } catch {
          setAttestation(null);
        }
      }
    } catch {
      // Fall back to empty state
    } finally {
      setIsLoading(false);
    }
  }, [wallet]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("kyc.title")} />

      <KycStatusCard attestation={attestation} />

      {disclosures.length > 0 && (
        <div className="space-y-3">
          {disclosures.map((d) => (
            <Card key={d.id} className="border-warning/30 bg-warning/5">
              <CardContent className="flex items-start gap-3 pt-4">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                <div>
                  <p className="text-sm font-medium">{d.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{d.body}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div>
        <h2 className="mb-4 text-lg font-semibold">{t("kyc.selectProvider")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {providers.map((provider) => (
            <Card
              key={provider.provider}
              className={!provider.enabled ? "opacity-60" : undefined}
            >
              <CardHeader className="flex flex-row items-center gap-3">
                <Shield className="size-5 text-primary" />
                <div className="flex-1">
                  <CardTitle className="text-base">{provider.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {provider.enabled ? t("kyc.mockDescription") : t("kyc.comingSoon")}
                  </CardDescription>
                </div>
                {!provider.enabled && (
                  <Badge variant="secondary">
                    <Lock className="mr-1 size-3" />
                    {t("kyc.comingSoon")}
                  </Badge>
                )}
              </CardHeader>
              {provider.enabled && (
                <CardContent>
                  <Button
                    className="w-full"
                    onClick={() => router.push("/kyc/verify")}
                  >
                    {t("kyc.startVerification")}
                  </Button>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
