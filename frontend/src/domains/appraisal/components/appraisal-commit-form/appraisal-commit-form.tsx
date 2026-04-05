"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { appraisalRepository } from "../../repositories/appraisal.repository";
import { computeCommitmentHash } from "@/lib/crypto/hash";

interface AppraisalCommitFormProps {
  assetId: string;
  appraiserWallet: string;
  onSuccess?: () => void;
}

export function AppraisalCommitForm({ assetId, appraiserWallet, onSuccess }: AppraisalCommitFormProps) {
  const t = useTranslations("appraisal");
  const [price, setPrice] = useState("");
  const [minHolders, setMinHolders] = useState("");
  const [salt, setSalt] = useState(() => crypto.randomUUID());
  const [stake, setStake] = useState("0.1");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const priceNum = parseFloat(price);
    const holdersNum = parseInt(minHolders, 10);
    if (!priceNum || !holdersNum) return;

    setIsLoading(true);
    try {
      const commitmentHash = await computeCommitmentHash(
        priceNum * 1e9,
        holdersNum,
        salt,
      );
      await appraisalRepository.commit({
        assetId,
        appraiser: appraiserWallet,
        commitmentHash,
        stakeLamports: parseFloat(stake) * 1e9,
      });
      toast.success(t("commitSuccess"));
      onSuccess?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("commitError"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>{t("priceSol")}</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="5.00"
          required
        />
      </div>
      <div className="space-y-2">
        <Label>{t("minHolders")}</Label>
        <Input
          type="number"
          min="1"
          value={minHolders}
          onChange={(e) => setMinHolders(e.target.value)}
          placeholder="10"
          required
        />
      </div>
      <div className="space-y-2">
        <Label>{t("salt")}</Label>
        <Input value={salt} onChange={(e) => setSalt(e.target.value)} required />
        <p className="text-xs text-muted-foreground">{t("saltHint")}</p>
      </div>
      <div className="space-y-2">
        <Label>{t("stakeSol")}</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={stake}
          onChange={(e) => setStake(e.target.value)}
          required
        />
      </div>
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? t("submitting") : t("submitCommit")}
      </Button>
    </form>
  );
}
