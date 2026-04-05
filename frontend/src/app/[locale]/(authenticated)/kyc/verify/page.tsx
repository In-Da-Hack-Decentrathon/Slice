"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/auth-context";
import { kycRepository } from "@/domains/identity/repositories/kyc.repository";
import { toast } from "sonner";

export default function KycVerifyPage() {
  const t = useTranslations();
  const router = useRouter();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    if (!user) return;
    setIsLoading(true);
    try {
      await kycRepository.submitMockKyc(user.walletAddress);
      toast.success(t("kyc.verified"));
      router.push("/kyc");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "KYC failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("kyc.title")}
        description={t("kyc.mockDescription")}
      />

      <Card className="max-w-md">
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm text-muted-foreground">
            {t("kyc.mockAutoGenerate")}
          </p>
          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? t("common.loading") : t("kyc.startVerification")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
