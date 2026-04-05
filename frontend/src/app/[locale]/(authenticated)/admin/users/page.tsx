"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListPage } from "@/components/ui/list-page";
import { SearchInput } from "@/components/ui/search-input";
import { CopyButton } from "@/components/ui/copy-button";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { useAuth } from "@/lib/auth/auth-context";
import type { Role, User } from "@/domains/identity/entities/user";
import { Users, ShieldAlert, Mail, Wallet, UserPlus } from "lucide-react";
import { toast } from "sonner";

type RoleFilter = "all" | Role;

const ASSIGNABLE_ROLES: Role[] = ["regular", "verifier", "appraiser", "lawyer", "notary", "admin"];

const ROLE_COLORS: Record<Role, string> = {
  regular: "bg-muted text-muted-foreground",
  verifier: "bg-primary/10 text-primary",
  appraiser: "bg-solana/10 text-solana",
  lawyer: "bg-success/10 text-success",
  notary: "bg-warning/10 text-warning",
  admin: "bg-destructive/10 text-destructive",
};

export default function AdminUsersPage() {
  const t = useTranslations("admin");
  const { hasRole } = useAuth();
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [search, setSearch] = useState("");

  const filters = {
    q: search || undefined,
    role: roleFilter === "all" ? undefined : roleFilter,
  };
  const fetchFn = useCallback(
    (params: typeof filters & { limit?: number; offset?: number }) =>
      userRepository.search(params),
    [],
  );

  const { items, pagination, isLoading, error, page, setPage, reload } =
    usePaginatedList(fetchFn, filters);

  if (!hasRole("admin")) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ShieldAlert className="size-12 text-destructive/50" />
        <p className="mt-4 text-lg font-medium">{t("noPermission")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AssignRoleForm onAssigned={reload} />

      <ListPage
        title={t("users")}
        description={t("usersDescription")}
        toolbar={
          <>
            <Tabs value={roleFilter} onValueChange={(v) => setRoleFilter(v as RoleFilter)}>
              <TabsList>
                <TabsTrigger value="all">{t("roleAll")}</TabsTrigger>
                <TabsTrigger value="regular">{t("roleRegular")}</TabsTrigger>
                <TabsTrigger value="verifier">{t("roleVerifier")}</TabsTrigger>
                <TabsTrigger value="appraiser">{t("roleAppraiser")}</TabsTrigger>
                <TabsTrigger value="lawyer">{t("roleLawyer")}</TabsTrigger>
                <TabsTrigger value="notary">{t("roleNotary")}</TabsTrigger>
                <TabsTrigger value="admin">{t("roleAdmin")}</TabsTrigger>
              </TabsList>
            </Tabs>
            <SearchInput
              value={search}
              onDebouncedChange={setSearch}
              placeholder={t("searchPlaceholder")}
              className="w-56"
            />
          </>
        }
        isLoading={isLoading}
        error={error}
        onRetry={reload}
        isEmpty={items.length === 0}
        emptyIcon={Users}
        emptyTitle={t("totalUsers")}
        emptyDescription={t("noUsersMatch")}
        pagination={pagination}
        page={page}
        onPageChange={setPage}
      >
        {items.map((user) => (
          <UserCard key={user.wallet} user={user} />
        ))}
      </ListPage>
    </div>
  );
}

function AssignRoleForm({ onAssigned }: { onAssigned: () => void }) {
  const t = useTranslations("admin");
  const [wallet, setWallet] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!wallet.trim() || !role) return;

    setIsSubmitting(true);
    try {
      await userRepository.setRole(wallet.trim(), role);
      toast.success(t("roleChanged"));
      setWallet("");
      setRole("");
      onAssigned();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("roleChangeFailed"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <UserPlus className="size-5 text-primary" />
          <CardTitle className="text-base">{t("assignRole")}</CardTitle>
        </div>
        <p className="text-sm text-muted-foreground">{t("assignRoleDescription")}</p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            placeholder={t("walletPlaceholder")}
            value={wallet}
            onChange={(e) => setWallet(e.target.value)}
            className="flex-1 font-mono text-sm"
          />
          <Select value={role} onValueChange={(v) => setRole(v as Role)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder={t("newRole")} />
            </SelectTrigger>
            <SelectContent>
              {ASSIGNABLE_ROLES.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={isSubmitting || !wallet.trim() || !role}>
            {isSubmitting ? "..." : t("assignRole")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function UserCard({ user }: { user: User }) {
  return (
    <Link href={`/admin/users/${user.wallet}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardContent className="flex items-center gap-4 p-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Mail className="size-4 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium">{user.name || user.email}</p>
              <Badge className={ROLE_COLORS[user.role]}>{user.role}</Badge>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              {user.name && <span className="truncate">{user.email}</span>}
              <Wallet className="size-3 shrink-0" />
              <span className="truncate font-mono">
                {user.wallet.slice(0, 8)}...{user.wallet.slice(-4)}
              </span>
              <CopyButton text={user.wallet} />
              <span className="ml-auto shrink-0">
                {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
