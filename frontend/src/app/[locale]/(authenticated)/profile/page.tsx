"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WalletBadge } from "@/domains/identity/components/wallet-badge";
import { KycStatusCard } from "@/domains/identity/components/kyc-status-card";
import { useAuth } from "@/lib/auth/auth-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Shield, Wallet, Key } from "lucide-react";

const ROLE_VARIANT: Record<string, "destructive" | "secondary" | "outline"> = {
  admin: "destructive",
};

export default function ProfilePage() {
  const t = useTranslations("profile");
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">{t("title")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} />

      <Card>
        <CardContent className="space-y-5 pt-6">
          {/* Email + role header */}
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <span className="text-lg font-semibold text-primary">
                {user.email[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-medium">{user.email}</p>
              <p className="text-xs text-muted-foreground">
                {t("memberSince")} {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
            <Badge variant={ROLE_VARIANT[role] ?? "secondary"}>{role}</Badge>
          </div>

          {/* Details grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoRow icon={Key} label={t("authMethod")} value={user.authMethod === "totp" ? "TOTP" : "Web3"} />
            <InfoRow icon={Wallet} label={t("walletType")} value={user.walletType === "custodial" ? t("custodial") : t("external")} />
          </div>

          {/* Wallet address */}
          <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2">
            <Wallet className="size-3.5 shrink-0 text-muted-foreground" />
            <WalletBadge address={user.walletAddress} />
          </div>
        </CardContent>
      </Card>

      <KycStatusCard attestation={null} />
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-md border px-3 py-2.5">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="ml-auto text-sm font-medium">{value}</span>
    </div>
  );
}
