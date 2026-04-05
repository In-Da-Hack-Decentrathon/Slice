"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { AssetStatusBadge } from "@/domains/asset/components/asset-status-badge";
import { AssetLifecycleStepper } from "@/domains/asset/components/asset-lifecycle-stepper";
import { VerificationTimeline } from "@/domains/asset/components/verification-timeline";
import { CopyButton } from "@/components/ui/copy-button";
import { ErrorState } from "@/components/ui/error-state";
import { assetRepository } from "@/domains/asset/repositories/asset.repository";
import type { Asset, AssetVerification } from "@/domains/asset/entities/asset";
import { Handshake, ArrowLeft, ImageIcon, Upload } from "lucide-react";
import { toast } from "sonner";

type Props = {
  params: Promise<{ assetId: string }>;
};

export default function AssetDetailPage({ params }: Props) {
  const { assetId } = use(params);
  const t = useTranslations();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [verifications, setVerifications] = useState<AssetVerification[]>([]);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error">("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [uploading, setUploading] = useState(false);

  async function handleUploadDocument(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const key = file.type.startsWith("image/") ? `photo_upload_${Date.now()}` : `doc_${file.name.replace(/\.[^.]+$/, "")}`;
      await assetRepository.uploadDocuments(assetId, file, key);
      toast.success(t("asset.detail.uploaded"));
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const [assetData, verificationsData] = await Promise.all([
        assetRepository.getById(assetId),
        assetRepository.getVerifications(assetId),
      ]);
      setAsset(assetData);
      setVerifications(verificationsData.verifications);
      setLoadState("idle");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t("common.error"));
      setLoadState("error");
    }
  }, [assetId, t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="aspect-[16/9] w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/assets">
            <ArrowLeft className="mr-1 size-4" />
            {t("common.back")}
          </Link>
        </Button>
        <ErrorState description={loadError ?? undefined} onRetry={() => void loadData()} />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/assets">
            <ArrowLeft className="mr-1 size-4" />
            {t("common.back")}
          </Link>
        </Button>
        <div className="py-12 text-center">
          <p className="text-muted-foreground">{t("common.noResults")}</p>
        </div>
      </div>
    );
  }

  const progress =
    asset.verificationThreshold > 0
      ? (asset.verificationCount / asset.verificationThreshold) * 100
      : 0;

  const photos = asset.photos ?? [];
  const characteristics = Object.entries(asset.characteristics ?? {});

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/assets">
          <ArrowLeft className="mr-1 size-4" />
          {t("common.back")}
        </Link>
      </Button>

      <PageHeader
        title={asset.description}
        actions={
          <div className="flex gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-sm transition-colors hover:bg-muted">
              <Upload className="size-4" />
              {uploading ? t("common.loading") : t("asset.detail.uploadDoc")}
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleUploadDocument}
                disabled={uploading}
                className="hidden"
              />
            </label>
            {asset.status === "verified" && (
              <Button asChild>
                <Link href="/deals/create">
                  <Handshake data-icon="inline-start" />
                  {t("asset.detail.createDeal")}
                </Link>
              </Button>
            )}
          </div>
        }
      />

      {/* Photo Gallery */}
      {photos.length > 0 && (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
              <img
                src={photos[selectedPhoto]}
                alt={asset.description}
                className="size-full object-cover"
              />
              <div className="absolute right-3 top-3">
                <AssetStatusBadge status={asset.status} />
              </div>
            </div>
            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {photos.map((url, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedPhoto(i)}
                    className={`shrink-0 overflow-hidden rounded-md border-2 transition-colors ${
                      i === selectedPhoto ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <img src={url} alt="" className="size-16 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {photos.length === 0 && (
        <div className="flex aspect-[21/9] items-center justify-center rounded-xl border bg-muted">
          <ImageIcon className="size-12 text-muted-foreground/30" />
        </div>
      )}

      <AssetLifecycleStepper status={asset.status} />

      {/* Characteristics */}
      {characteristics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("asset.detail.characteristics")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {characteristics.map(([key, value]) => (
                <div key={key} className="flex items-center justify-between rounded-md border px-3 py-2">
                  <span className="text-xs text-muted-foreground">{key}</span>
                  <span className="text-sm font-medium">{value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("asset.card.status")}</CardTitle>
          </CardHeader>
          <CardContent>
            <AssetStatusBadge status={asset.status} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("asset.card.verifications")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>{asset.verificationCount}/{asset.verificationThreshold}</span>
            </div>
            <Progress value={progress} className="h-2" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("asset.card.owner")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 font-mono text-sm">
            <span className="break-all">{asset.currentOwner}</span>
            <CopyButton text={asset.currentOwner} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("asset.detail.verificationTimeline")}</CardTitle>
        </CardHeader>
        <CardContent>
          <VerificationTimeline
            verifications={verifications}
            threshold={asset.verificationThreshold}
          />
        </CardContent>
      </Card>
    </div>
  );
}
