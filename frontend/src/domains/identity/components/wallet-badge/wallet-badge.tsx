"use client";

import { Wallet } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils";

interface WalletBadgeProps {
  address: string;
  className?: string;
}

function truncateAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export function WalletBadge({ address, className }: WalletBadgeProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-mono",
        className
      )}
    >
      <Wallet className="size-3 text-muted-foreground" />
      <span>{truncateAddress(address)}</span>
      <CopyButton text={address} />
    </div>
  );
}
