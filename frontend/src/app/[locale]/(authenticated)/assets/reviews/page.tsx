"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ReviewCard } from "@/domains/asset/components/review-card";
import { assetRepository } from "@/domains/asset/repositories/asset.repository";
import { useAuth } from "@/lib/auth/auth-context";
import type { ReviewStatus, VerificationRequest } from "@/domains/asset/entities/asset";
import { ClipboardCheck } from "lucide-react";

type Filter = "all" | ReviewStatus;

export default function ReviewsPage() {
  const t = useTranslations();
  const { user, isLoading: authLoading } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const [reviews, setReviews] = useState<VerificationRequest[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  const wallet = user?.walletAddress ?? null;

  const loadReviews = useCallback(async () => {
    if (!wallet) return;
    setLoadState("loading");
    setLoadError(null);
    try {
      const list = await assetRepository.getMyReviews(wallet);
      setReviews(list);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load reviews");
      setLoadState("error");
    }
  }, [wallet]);

  useEffect(() => {
    if (authLoading) return;
    if (!wallet) {
      setReviews([]);
      setLoadState("idle");
      return;
    }
    void loadReviews();
  }, [authLoading, wallet, loadReviews]);

  const filtered = useMemo(
    () =>
      filter === "all" ? reviews : reviews.filter((r) => r.status === filter),
    [reviews, filter],
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("asset.reviews.title")} />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="all">{t("asset.list.all")}</TabsTrigger>
          <TabsTrigger value="pending">{t("asset.review.pending")}</TabsTrigger>
          <TabsTrigger value="approved">{t("asset.review.approved")}</TabsTrigger>
          <TabsTrigger value="signed_on_chain">{t("asset.review.signed")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {(authLoading || (wallet && loadState === "loading")) && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      )}

      {!authLoading && wallet && loadState === "error" && (
        <ErrorState description={loadError ?? undefined} onRetry={() => void loadReviews()} />
      )}

      {!authLoading && loadState !== "loading" && loadState !== "error" && filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={t("asset.reviews.empty")}
          description={t("asset.reviews.emptyDescription")}
        />
      ) : !authLoading && loadState !== "loading" && loadState !== "error" && filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
