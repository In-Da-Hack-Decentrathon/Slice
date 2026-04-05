import { AppShell } from "@/components/layout/app-shell";
import { AuthGuard } from "@/lib/auth/auth-guard";
import type { ReactNode } from "react";

export default function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
