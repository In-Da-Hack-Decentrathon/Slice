"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { CopyButton } from "@/components/ui/copy-button";
import { Plus, Key } from "lucide-react";
import { toast } from "sonner";
import { keyRepository } from "@/domains/identity/repositories/key.repository";
import { useAuth } from "@/lib/auth/auth-context";
import type { PublicKeyRecord } from "@/domains/identity/entities/user";

export default function KeysPage() {
  const t = useTranslations("profile");
  const tc = useTranslations("common");
  const { user } = useAuth();
  const [newKey, setNewKey] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [keys, setKeys] = useState<PublicKeyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadKeys = useCallback(async () => {
    if (!user?.walletAddress) return;
    setIsLoading(true);
    try {
      const record = await keyRepository.getOwner(user.walletAddress);
      setKeys(record ? [record] : []);
    } catch {
      setKeys([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.walletAddress]);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  async function handleAddKey() {
    if (!newKey || !user?.walletAddress) return;
    setIsAdding(true);
    try {
      await keyRepository.add({
        ownerWallet: user.walletAddress,
        publicKeyHash: "",
        rightGrantedBy: "",
        publicKey: newKey,
      });
      toast.success(t("addKey"));
      setNewKey("");
      setIsOpen(false);
      void loadKeys();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tc("error"));
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("keysTitle")}
        actions={
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus data-icon="inline-start" />
                {t("addKey")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("addKey")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pubkey">{t("publicKey")}</Label>
                  <Input
                    id="pubkey"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="0x..."
                    className="font-mono"
                  />
                </div>
                <Button className="w-full" onClick={handleAddKey} disabled={!newKey || isAdding}>
                  {isAdding ? "..." : t("addKey")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <div className="h-24 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      ) : keys.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Key}
              title={t("noKeys")}
              description={t("keysDescription")}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {keys.map((k) => (
            <Card key={k.publicKeyHash}>
              <CardContent className="flex items-center gap-3 pt-4">
                <Key className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 font-mono text-xs break-all">{k.publicKey}</span>
                <CopyButton text={k.publicKey} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
