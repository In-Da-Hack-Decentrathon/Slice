"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CopyButton } from "@/components/ui/copy-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";
import { useBalance } from "@/hooks/use-balance";
import { authRepository } from "@/domains/identity/repositories/auth.repository";
import type { WalletType } from "@/domains/identity/entities/user";
import { RefreshCw, CircleDot, Link2, Plus, Star } from "lucide-react";
import { toast } from "sonner";

export default function WalletPage() {
  const t = useTranslations("profile");
  const { user, refreshUser } = useAuth();
  const { publicKey, connected, wallet: connectedWallet } = useWallet();
  const { balance, isLoading: balanceLoading, refresh } = useBalance(publicKey);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addAddress, setAddAddress] = useState("");
  const [addType, setAddType] = useState<WalletType>("external");
  const [addLoading, setAddLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">{t("walletTitle")}</p>
      </div>
    );
  }

  async function handleAddWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!addAddress.trim()) return;
    setAddLoading(true);
    try {
      await authRepository.addWallet({
        walletAddress: addAddress.trim(),
        walletType: addType,
      });
      toast.success(t("walletAdded"));
      setAddAddress("");
      setShowAddForm(false);
      await refreshUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("walletActionFailed"));
    } finally {
      setAddLoading(false);
    }
  }

  async function handleSetPrimary(address: string) {
    setActionLoading(address);
    try {
      await authRepository.setPrimaryWallet(address);
      toast.success(t("primaryWalletSet"));
      await refreshUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("walletActionFailed"));
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("walletTitle")} />

      {/* Connected Solana Wallet */}
      <Card className={connected ? "border-success/30" : undefined}>
        <CardHeader className="flex flex-row items-center gap-3">
          <CircleDot className={`size-5 ${connected ? "text-success" : "text-muted-foreground"}`} />
          <div className="flex-1">
            <CardTitle className="text-base">
              {connected ? t("connectedWallet") : t("connectWallet")}
            </CardTitle>
            {connected && connectedWallet?.adapter.name && (
              <p className="text-xs text-muted-foreground">{connectedWallet.adapter.name}</p>
            )}
          </div>
          <WalletMultiButton />
        </CardHeader>
        {connected && publicKey && (
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-md bg-muted p-2.5 font-mono text-xs break-all">
                {publicKey.toBase58()}
              </div>
              <CopyButton text={publicKey.toBase58()} />
            </div>
            <div className="flex items-baseline gap-2">
              {balanceLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <span className="text-3xl font-bold">
                  {balance !== null ? balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : "—"}
                </span>
              )}
              <span className="text-lg text-muted-foreground">SOL</span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={refresh}
                disabled={balanceLoading}
                aria-label="Refresh balance"
                className="ml-1"
              >
                <RefreshCw className={`size-3.5 ${balanceLoading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Platform wallet */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-3">
          <Link2 className="size-5 text-solana" />
          <div className="flex-1">
            <CardTitle className="text-base">{t("walletAddress")}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("platformAccount")}</p>
          </div>
          <Badge variant="outline">
            {user.walletType === "custodial" ? t("custodial") : t("external")}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-md bg-muted p-2.5 font-mono text-xs break-all">
              {user.walletAddress}
            </div>
            <CopyButton text={user.walletAddress} />
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={actionLoading === user.walletAddress}
            onClick={() => handleSetPrimary(user.walletAddress)}
          >
            <Star className="mr-1 size-3.5" />
            {t("setPrimary")}
          </Button>
        </CardContent>
      </Card>

      {/* Add Wallet */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          {showAddForm ? (
            <form onSubmit={handleAddWallet} className="space-y-3">
              <Input
                placeholder={t("walletPlaceholder")}
                value={addAddress}
                onChange={(e) => setAddAddress(e.target.value)}
                className="font-mono text-sm"
              />
              <div className="flex gap-3">
                <Select value={addType} onValueChange={(v) => setAddType(v as WalletType)}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custodial">{t("custodial")}</SelectItem>
                    <SelectItem value="external">{t("external")}</SelectItem>
                  </SelectContent>
                </Select>
                <Button type="submit" disabled={addLoading || !addAddress.trim()}>
                  {addLoading ? "..." : t("addWallet")}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowAddForm(false)}>
                  {t("cancel")}
                </Button>
              </div>
            </form>
          ) : (
            <Button variant="outline" className="w-full" onClick={() => setShowAddForm(true)}>
              <Plus className="mr-2 size-4" />
              {t("addWallet")}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
