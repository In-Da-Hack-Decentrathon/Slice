import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type StatusVariant =
  | "pending"
  | "success"
  | "active"
  | "completed"
  | "error"
  | "expired";

const variantStyles: Record<StatusVariant, string> = {
  pending: "bg-warning/10 text-warning",
  success: "bg-success/10 text-success",
  active: "bg-primary/10 text-primary",
  completed: "bg-secondary text-secondary-foreground",
  error: "bg-destructive/10 text-destructive",
  expired: "bg-muted text-muted-foreground",
};

interface StatusBadgeProps {
  variant: StatusVariant;
  children: ReactNode;
  className?: string;
}

export function StatusBadge({ variant, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
