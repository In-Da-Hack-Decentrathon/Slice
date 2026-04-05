"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ReviewStatusBadge } from "@/domains/asset/components/asset-status-badge";
import { ErrorState } from "@/components/ui/error-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { assetRepository } from "@/domains/asset/repositories/asset.repository";
import { useAuth } from "@/lib/auth/auth-context";
import { useWallet } from "@solana/wallet-adapter-react";
import { toast } from "sonner";
import { CheckCircle, XCircle, Pen } from "lucide-react";
import type { VerificationRequest } from "@/domains/asset/entities/asset";

type Props = {
  params: Promise<{ requestId: string }>;
};

export default function ReviewDetailPage({ params }: Props) {
  const { requestId } = use(params);
  const t = useTranslations();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { publicKey, signMessage } = useWallet();
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [review, setReview] = useState<VerificationRequest | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  const wallet = user?.walletAddress ?? null;

  const loadReview = useCallback(async () => {
    if (!wallet) return;
    setLoadState("loading");
    setLoadError(null);
    try {
      const reviews = await assetRepository.getMyReviews(wallet);
      const found = reviews.find((r) => r.id === requestId) ?? null;
      setReview(found);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load review");
      setLoadState("error");
    }
  }, [wallet, requestId]);

  useEffect(() => {
    if (authLoading) return;
    if (!wallet) {
      setReview(null);
      setLoadState("idle");
      return;
    }
    void loadReview();
  }, [authLoading, wallet, loadReview]);

  async function handleAction(action: "approve" | "reject") {
    setIsLoading(true);
    try {
      await assetRepository.review(requestId, { action, notes: notes || undefined });
      toast.success(action === "approve" ? "Approved" : "Rejected");
      router.push("/assets/reviews");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignOnChain() {
    if (!review || !publicKey || !signMessage || !user) {
      toast.error("Wallet not connected");
      return;
    }
    setIsLoading(true);
    try {
      // Compute SHA-256 of assetId as the message to sign
      const assetIdBytes = new TextEncoder().encode(review.assetId);
      const hashBuffer = await crypto.subtle.digest("SHA-256", assetIdBytes.buffer as ArrayBuffer);
      const hashBytes = new Uint8Array(hashBuffer);

      // Sign with wallet
      const signatureBytes = await signMessage(hashBytes);
      const signature = Buffer.from(signatureBytes).toString("hex");
      const publicKeyHex = Buffer.from(publicKey.toBytes()).toString("hex");

      // Compute verifier name hash
      const nameHashData = new TextEncoder().encode(user.email);
      const nameHashBuffer = await crypto.subtle.digest("SHA-256", nameHashData.buffer as ArrayBuffer);
      const nameHashArray = Array.from(new Uint8Array(nameHashBuffer));
      const verifierNameHash = "0x" + nameHashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

      await assetRepository.verify({
        assetId: review.assetId,
        verifierWallet: publicKey.toBase58(),
        verifierNameHash,
        publicKeyUsed: publicKeyHex,
        signature,
      });

      toast.success("Signed on blockchain");
      router.push("/assets/reviews");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Signing failed");
    } finally {
      setIsLoading(false);
    }
  }

  if (loadState === "loading" || authLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error") {
    return <ErrorState description={loadError ?? undefined} onRetry={() => void loadReview()} />;
  }

  if (!review) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Review not found: {requestId}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={`Review: ${review.assetId}`} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Asset</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-sm">{review.assetId}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("asset.card.status")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ReviewStatusBadge status={review.status} />
          </CardContent>
        </Card>
      </div>

      {review.status === "pending" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("asset.reviews.notes")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">{t("asset.reviews.notes")}</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes..."
                rows={3}
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                onClick={() => handleAction("approve")}
                disabled={isLoading}
                className="gap-2"
              >
                <CheckCircle className="size-4" />
                {t("asset.reviews.approve")}
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleAction("reject")}
                disabled={isLoading}
                className="gap-2"
              >
                <XCircle className="size-4" />
                {t("asset.reviews.reject")}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {review.status === "approved" && (
        <Card>
          <CardContent className="pt-6">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className="w-full gap-2" disabled={isLoading}>
                  <Pen className="size-4" />
                  {t("asset.reviews.signOnChain")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("asset.reviews.signOnChain")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action will record your verification signature on the
                    Solana blockchain. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleSignOnChain}>
                    {t("common.confirm")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
