"use client";

import type { ReactNode } from "react";
import type { Role } from "@/domains/identity/entities/user";
import { useAuth } from "@/lib/auth/auth-context";

interface RoleGuardProps {
  /** Roles that are allowed to see the children */
  allowed: Role[];
  /** Optional fallback when the role doesn't match (defaults to null) */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Conditionally renders children based on the current user's on-chain role.
 * Admin always has access.
 */
export function RoleGuard({ allowed, fallback = null, children }: RoleGuardProps) {
  const { role } = useAuth();

  if (role === "admin" || allowed.includes(role)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}
