"use client";

import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DealStatusBadge } from "@/domains/agreement/components/deal-status-badge";
import { AGREEMENT_TYPE_LABELS, type Agreement } from "@/domains/agreement/entities/agreement";
import { ArrowRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface DealCardProps {
  deal: Agreement;
  className?: string;
}

function truncateWallet(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function formatPayment(amount: string, mint: string | null): string {
  const lamports = BigInt(amount);
  if (lamports === 0n) return "—";
  const sol = Number(lamports) / 1e9;
  return mint ? `${sol} tokens` : `${sol} SOL`;
}

function timeUntil(dateStr: string): string {
  const diff = new Date(dateStr).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}

export function DealCard({ deal, className }: DealCardProps) {
  const typeLabel = AGREEMENT_TYPE_LABELS[deal.agreementType].en;

  return (
    <Link href={`/deals/${deal.agreementId}`}>
      <Card
        className={cn(
          "transition-all hover:shadow-md hover:border-primary/30 cursor-pointer",
          className
        )}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
          <div>
            <CardTitle className="text-base">{deal.agreementId}</CardTitle>
            <Badge variant="outline" className="mt-1 text-xs">
              {typeLabel}
            </Badge>
          </div>
          <DealStatusBadge status={deal.status} />
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Party A</span>
            <span className="font-mono text-xs">{truncateWallet(deal.partyA)}</span>
          </div>
          {deal.partyB && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Party B</span>
              <span className="font-mono text-xs">{truncateWallet(deal.partyB)}</span>
            </div>
          )}
          {deal.assetA && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Asset A</span>
              <span className="text-xs">{deal.assetA}</span>
            </div>
          )}
          {BigInt(deal.paymentB.amount) > 0n && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Payment</span>
              <span className="font-medium text-solana">
                {formatPayment(deal.paymentB.amount, deal.paymentB.mint)}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
            <Clock className="size-3" />
            <span>{timeUntil(deal.expirationTime)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
