"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { CopyButton } from "@/components/ui/copy-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import { useAuth } from "@/lib/auth/auth-context";
import type { Role, User, UserReputation } from "@/domains/identity/entities/user";
import { formatSol } from "@/lib/format";
import { toast } from "sonner";
import {
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingUp,
  TrendingDown,
  Vote,
  Coins,
} from "lucide-react";

const ALL_ROLES: Role[] = ["regular", "verifier", "appraiser", "lawyer", "notary", "admin"];

type Props = {
  params: Promise<{ wallet: string }>;
};

export default function AdminUserDetailPage({ params }: Props) {
  const { wallet } = use(params);
  const t = useTranslations("admin");
  const { hasRole } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [reputation, setReputation] = useState<UserReputation | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<Role | "">("");
  const [roleLoading, setRoleLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const [userData, repData] = await Promise.allSettled([
        userRepository.getByWallet(wallet),
        userRepository.getReputation(wallet),
      ]);
      if (userData.status === "fulfilled") {
        setUser(userData.value);
        setNewRole(userData.value.role);
      } else {
        throw new Error("User not found");
      }
      if (repData.status === "fulfilled") {
        setReputation(repData.value);
      }
      setLoadState("ready");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load user");
      setLoadState("error");
    }
  }, [wallet]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleRoleChange() {
    if (!newRole || newRole === user?.role) return;
    setRoleLoading(true);
    try {
      const updated = await userRepository.setRole(wallet, newRole);
      setUser(updated);
      toast.success(t("roleChanged"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("roleChangeFailed"));
    } finally {
      setRoleLoading(false);
    }
  }

  if (!hasRole("admin")) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ShieldAlert className="size-12 text-destructive/50" />
        <p className="mt-4 text-lg font-medium">{t("noPermission")}</p>
      </div>
    );
  }

  if (loadState === "loading") {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (loadState === "error" || !user) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/users">
            <ArrowLeft className="mr-1 size-4" />
            {t("back")}
          </Link>
        </Button>
        <ErrorState description={loadError ?? "User not found"} onRetry={() => void loadData()} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/admin/users">
          <ArrowLeft className="mr-1 size-4" />
          {t("users")}
        </Link>
      </Button>

      <PageHeader title={t("userDetail")} />

      {/* User info */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <span className="text-lg font-semibold text-primary">
                {(user.name || user.email)?.[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-medium">{user.name || user.email}</p>
              {user.name && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}
              <p className="text-xs text-muted-foreground">
                {t("joined")} {new Date(user.createdAt).toLocaleString()}
              </p>
            </div>
            <Badge variant="outline" className="text-sm">{user.role}</Badge>
          </div>
          <div className="flex items-center gap-2 rounded-md bg-muted p-2.5">
            <span className="flex-1 font-mono text-xs break-all text-muted-foreground">
              {user.wallet}
            </span>
            <CopyButton text={user.wallet} />
          </div>
        </CardContent>
      </Card>

      {/* Role Management */}
      <Card className="border-primary/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <CardTitle className="text-base">{t("changeRole")}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t("changeRoleDescription")}
          </p>
          <div className="flex items-center gap-3">
            <Select value={newRole} onValueChange={(v) => setNewRole(v as Role)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder={t("newRole")} />
              </SelectTrigger>
              <SelectContent>
                {ALL_ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  disabled={roleLoading || !newRole || newRole === user.role}
                >
                  {roleLoading ? "..." : t("changeRole")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("changeRole")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("confirmRoleChange")}
                    <span className="mt-2 flex items-center gap-2">
                      <Badge variant="outline">{user.role}</Badge>
                      <span>→</span>
                      <Badge variant="default">{newRole}</Badge>
                    </span>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRoleChange}>
                    {t("confirm")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>

      {/* Reputation */}
      {reputation && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("reputation")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <StatCard
                icon={Star}
                label={t("ratingScore")}
                value={String(reputation.ratingScore)}
                color={reputation.ratingScore >= 0 ? "text-success" : "text-destructive"}
              />
              <StatCard
                icon={TrendingUp}
                label={t("successfulDeals")}
                value={String(reputation.successfulDeals)}
                color="text-success"
              />
              <StatCard
                icon={TrendingDown}
                label={t("failedDeals")}
                value={String(reputation.failedDeals)}
                color="text-destructive"
              />
              <StatCard
                icon={Vote}
                label={t("totalVotes")}
                value={String(reputation.totalVotesCast)}
                color="text-primary"
              />
              <StatCard
                icon={Coins}
                label={t("stake")}
                value={formatSol(reputation.stakeLamports)}
                color="text-solana"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Star;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <Icon className={`size-5 shrink-0 ${color}`} />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-bold">{value}</p>
      </div>
    </div>
  );
}
