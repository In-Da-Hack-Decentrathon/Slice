import { StatusBadge, type StatusVariant } from "@/components/ui/status-badge";
import type { AssetStatus, ReviewStatus } from "@/domains/asset/entities/asset";
import { useTranslations } from "next-intl";

const assetStatusMap: Record<AssetStatus, { variant: StatusVariant; key: string }> = {
  pending_verification: { variant: "pending", key: "asset.status.pending" },
  notary_pre_check: { variant: "active", key: "asset.status.notaryPreCheck" },
  verified: { variant: "success", key: "asset.status.verified" },
  pending_evaluation: { variant: "pending", key: "asset.status.pendingEvaluation" },
  evaluated: { variant: "success", key: "asset.status.evaluated" },
  funding: { variant: "active", key: "asset.status.funding" },
  in_legal_pool: { variant: "pending", key: "asset.status.inLegalPool" },
  legal_processing: { variant: "active", key: "asset.status.legalProcessing" },
  legally_bound: { variant: "success", key: "asset.status.legallyBound" },
  notary_post_check: { variant: "active", key: "asset.status.notaryPostCheck" },
  fractionalized: { variant: "completed", key: "asset.status.fractionalized" },
  dissolved: { variant: "error", key: "asset.status.dissolved" },
  cancelled: { variant: "error", key: "asset.status.cancelled" },
  locked_in_contract: { variant: "active", key: "asset.status.locked" },
};

const reviewStatusMap: Record<ReviewStatus, { variant: StatusVariant; key: string }> = {
  pending: { variant: "pending", key: "asset.review.pending" },
  approved: { variant: "success", key: "asset.review.approved" },
  rejected: { variant: "error", key: "asset.review.rejected" },
  signed_on_chain: { variant: "completed", key: "asset.review.signed" },
};

interface AssetStatusBadgeProps {
  status: AssetStatus;
}

export function AssetStatusBadge({ status }: AssetStatusBadgeProps) {
  const t = useTranslations();
  const { variant, key } = assetStatusMap[status];
  return <StatusBadge variant={variant}>{t(key)}</StatusBadge>;
}

interface ReviewStatusBadgeProps {
  status: ReviewStatus;
}

export function ReviewStatusBadge({ status }: ReviewStatusBadgeProps) {
  const t = useTranslations();
  const { variant, key } = reviewStatusMap[status];
  return <StatusBadge variant={variant}>{t(key)}</StatusBadge>;
}
