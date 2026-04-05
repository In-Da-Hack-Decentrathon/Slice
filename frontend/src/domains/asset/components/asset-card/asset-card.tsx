"use client";

import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { AssetStatusBadge } from "@/domains/asset/components/asset-status-badge";
import type { Asset } from "@/domains/asset/entities/asset";
import { Link } from "@/i18n/navigation";
import { ImageIcon } from "lucide-react";

interface AssetCardProps {
  asset: Asset;
  className?: string;
}

function truncateWallet(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function AssetCard({ asset, className }: AssetCardProps) {
  const progress =
    asset.verificationThreshold > 0
      ? (asset.verificationCount / asset.verificationThreshold) * 100
      : 0;

  const thumbnail = asset.photos?.[0];
  const charEntries = Object.entries(asset.characteristics ?? {}).slice(0, 3);

  return (
    <Link href={`/assets/${asset.assetId}`}>
      <article
        className={cn(
          "group overflow-hidden rounded-lg border border-border bg-card",
          "transition-all hover:shadow-md hover:border-primary/30",
          "cursor-pointer",
          className
        )}
      >
        {/* Photo thumbnail */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={asset.description}
              className="size-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center">
              <ImageIcon className="size-10 text-muted-foreground/30" />
            </div>
          )}
          <div className="absolute right-2 top-2">
            <AssetStatusBadge status={asset.status} />
          </div>
          {asset.photos?.length > 1 && (
            <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-xs text-white">
              {asset.photos.length}+
            </span>
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <p className="line-clamp-2 text-sm font-medium leading-snug">
            {asset.description}
          </p>

          {/* Characteristics chips */}
          {charEntries.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {charEntries.map(([key, value]) => (
                <span
                  key={key}
                  className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                >
                  {value}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-mono">{truncateWallet(asset.currentOwner)}</span>
              <span>{asset.verificationCount}/{asset.verificationThreshold}</span>
            </div>
            <Progress
              value={progress}
              className="h-1"
              aria-label={`Verification progress: ${asset.verificationCount} of ${asset.verificationThreshold}`}
            />
          </div>
        </div>
      </article>
    </Link>
  );
}
