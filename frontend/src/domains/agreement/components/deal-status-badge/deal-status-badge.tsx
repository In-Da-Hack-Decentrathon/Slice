import { StatusBadge, type StatusVariant } from "@/components/ui/status-badge";
import type { AgreementStatus } from "@/domains/agreement/entities/agreement";
import { useTranslations } from "next-intl";

const statusMap: Record<AgreementStatus, { variant: StatusVariant; key: string }> = {
  proposed: { variant: "pending", key: "deal.status.proposed" },
  accepted_and_locked: { variant: "active", key: "deal.status.locked" },
  executed: { variant: "completed", key: "deal.status.executed" },
  expired_reverted: { variant: "expired", key: "deal.status.expired" },
  cancelled: { variant: "error", key: "deal.status.cancelled" },
  vetoed: { variant: "error", key: "deal.status.vetoed" },
  voting_in_progress: { variant: "active", key: "deal.status.voting" },
};

interface DealStatusBadgeProps {
  status: AgreementStatus;
}

export function DealStatusBadge({ status }: DealStatusBadgeProps) {
  const t = useTranslations();
  const { variant, key } = statusMap[status];
  return <StatusBadge variant={variant}>{t(key)}</StatusBadge>;
}
