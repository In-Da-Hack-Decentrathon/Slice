"use client";

import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReviewStatusBadge } from "@/domains/asset/components/asset-status-badge";
import type { VerificationRequest } from "@/domains/asset/entities/asset";
import { ArrowRight } from "lucide-react";

interface ReviewCardProps {
  review: VerificationRequest;
}

function truncateWallet(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">Asset: {review.assetId}</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            From: {truncateWallet(review.requesterWallet)}
          </p>
        </div>
        <ReviewStatusBadge status={review.status} />
      </CardHeader>
      <CardContent className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {new Date(review.createdAt).toLocaleDateString()}
        </p>
        {review.status === "pending" && (
          <Button size="sm" variant="outline" asChild>
            <Link href={`/assets/reviews/${review.id}`}>
              Review
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
