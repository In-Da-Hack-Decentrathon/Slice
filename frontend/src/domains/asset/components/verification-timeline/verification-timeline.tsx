import { CheckCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssetVerification } from "@/domains/asset/entities/asset";

interface VerificationTimelineProps {
  verifications: AssetVerification[];
  threshold: number;
}

function truncateWallet(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function VerificationTimeline({
  verifications,
  threshold,
}: VerificationTimelineProps) {
  const remaining = threshold - verifications.length;

  return (
    <div className="space-y-3">
      {verifications.map((v, i) => (
        <div key={i} className="flex items-start gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success/10">
            <CheckCircle className="size-4 text-success" />
          </div>
          <div className="flex-1 pt-0.5">
            <p className="text-sm font-medium">
              Verification #{v.index + 1}
            </p>
            <p className="text-xs text-muted-foreground">
              by {truncateWallet(v.verifierWallet)}
            </p>
            <p className="text-xs text-muted-foreground">
              {new Date(v.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
      ))}

      {Array.from({ length: Math.max(0, remaining) }).map((_, i) => (
        <div
          key={`pending-${i}`}
          className={cn("flex items-start gap-3", "opacity-50")}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
            <Clock className="size-4 text-muted-foreground" />
          </div>
          <div className="flex-1 pt-0.5">
            <p className="text-sm font-medium text-muted-foreground">
              Verification #{verifications.length + i + 1}
            </p>
            <p className="text-xs text-muted-foreground">Awaiting verifier</p>
          </div>
        </div>
      ))}
    </div>
  );
}
