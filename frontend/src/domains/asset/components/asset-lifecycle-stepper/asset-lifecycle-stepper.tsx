"use client";

import { cn } from "@/lib/utils";
import type { AssetStatus } from "@/domains/asset/entities/asset";
import {
  ClipboardCheck,
  Shield,
  BarChart3,
  Banknote,
  FileCheck,
  ShieldCheck,
  Coins,
  type LucideIcon,
} from "lucide-react";

interface Step {
  key: string;
  label: string;
  icon: LucideIcon;
  statuses: AssetStatus[];
}

const LIFECYCLE_STEPS: Step[] = [
  {
    key: "verification",
    label: "Verification",
    icon: ClipboardCheck,
    statuses: ["pending_verification"],
  },
  {
    key: "precheck",
    label: "Notary Pre-Check",
    icon: Shield,
    statuses: ["notary_pre_check", "verified"],
  },
  {
    key: "appraisal",
    label: "Appraisal",
    icon: BarChart3,
    statuses: ["pending_evaluation", "evaluated"],
  },
  {
    key: "funding",
    label: "Funding",
    icon: Banknote,
    statuses: ["funding"],
  },
  {
    key: "legal",
    label: "Legal",
    icon: FileCheck,
    statuses: ["in_legal_pool", "legal_processing", "legally_bound"],
  },
  {
    key: "postcheck",
    label: "Post-Check",
    icon: ShieldCheck,
    statuses: ["notary_post_check"],
  },
  {
    key: "fractionalized",
    label: "Fractionalized",
    icon: Coins,
    statuses: ["fractionalized"],
  },
];

function getStepIndex(status: AssetStatus): number {
  for (let i = 0; i < LIFECYCLE_STEPS.length; i++) {
    if (LIFECYCLE_STEPS[i]!.statuses.includes(status)) return i;
  }
  return -1;
}

interface AssetLifecycleStepperProps {
  status: AssetStatus;
}

export function AssetLifecycleStepper({ status }: AssetLifecycleStepperProps) {
  const currentIndex = getStepIndex(status);

  // Don't show stepper for terminal/non-lifecycle statuses
  if (status === "cancelled" || status === "dissolved" || status === "locked_in_contract") {
    return null;
  }

  return (
    <div className="w-full">
      {/* Desktop: horizontal */}
      <div className="hidden sm:flex items-center gap-1">
        {LIFECYCLE_STEPS.map((step, i) => {
          const Icon = step.icon;
          const isPast = i < currentIndex;
          const isCurrent = i === currentIndex;
          const isFuture = i > currentIndex;

          return (
            <div key={step.key} className="flex items-center flex-1 last:flex-none">
              <div
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                  isPast && "bg-success/10 text-success",
                  isCurrent && "bg-primary/10 text-primary ring-1 ring-primary/30",
                  isFuture && "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="hidden lg:inline">{step.label}</span>
              </div>
              {i < LIFECYCLE_STEPS.length - 1 && (
                <div
                  className={cn(
                    "mx-1 h-px flex-1",
                    i < currentIndex ? "bg-success" : "bg-border",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile: vertical */}
      <div className="flex flex-col gap-1 sm:hidden">
        {LIFECYCLE_STEPS.map((step, i) => {
          const Icon = step.icon;
          const isPast = i < currentIndex;
          const isCurrent = i === currentIndex;
          const isFuture = i > currentIndex;

          return (
            <div key={step.key} className="flex items-center gap-2">
              <div
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  isPast && "bg-success/10 text-success",
                  isCurrent && "bg-primary/10 text-primary ring-1 ring-primary/30",
                  isFuture && "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-3" />
              </div>
              <span
                className={cn(
                  "text-xs",
                  isCurrent && "font-medium text-primary",
                  isPast && "text-success",
                  isFuture && "text-muted-foreground",
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
