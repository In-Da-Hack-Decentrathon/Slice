"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { AuthLayout } from "@/components/layout/auth-layout";
import { TotpQrCode } from "@/domains/identity/components/totp-qr-code";
import { Button } from "@/components/ui/button";

export default function TotpSetupPage() {
  const t = useTranslations();
  const router = useRouter();
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    const storedUri = sessionStorage.getItem("totp-uri");
    if (!storedUri) {
      router.push("/auth/register");
      return;
    }
    setUri(storedUri);
  }, [router]);

  if (!uri) return null;

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold">{t("auth.totp.setupTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("auth.totp.setupDescription")}
          </p>
        </div>
        <TotpQrCode uri={uri} />
        <Button
          className="w-full"
          onClick={() => router.push("/auth/totp-verify")}
        >
          {t("auth.totp.continue")}
        </Button>
      </div>
    </AuthLayout>
  );
}
