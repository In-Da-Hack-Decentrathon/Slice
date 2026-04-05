"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface CountdownProps {
  deadline: string;
  className?: string;
}

export function Countdown({ deadline, className }: CountdownProps) {
  const [remaining, setRemaining] = useState(() => computeRemaining(deadline));

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(computeRemaining(deadline));
    }, 60_000); // update every minute
    return () => clearInterval(interval);
  }, [deadline]);

  if (remaining.expired) {
    return (
      <span className={cn("text-destructive font-medium", className)}>
        Expired
      </span>
    );
  }

  const isUrgent = remaining.totalMs < 24 * 60 * 60 * 1000;

  return (
    <span
      className={cn(
        "font-medium",
        isUrgent ? "text-destructive" : "text-muted-foreground",
        className,
      )}
    >
      {remaining.text}
    </span>
  );
}

function computeRemaining(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return { expired: true, text: "Expired", totalMs: 0 };

  const days = Math.floor(ms / (24 * 60 * 60 * 1000));
  const hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (days === 0) parts.push(`${minutes}m`);

  return { expired: false, text: `${parts.join(" ")} left`, totalMs: ms };
}
