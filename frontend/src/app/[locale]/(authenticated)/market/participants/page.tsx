"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ListPage } from "@/components/ui/list-page";
import { SearchInput } from "@/components/ui/search-input";
import { CopyButton } from "@/components/ui/copy-button";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import type { Role, User } from "@/domains/identity/entities/user";
import { Users, Mail, Wallet } from "lucide-react";

type RoleFilter = "all" | Role;

const ROLE_COLORS: Record<Role, string> = {
  regular: "bg-muted text-muted-foreground",
  verifier: "bg-primary/10 text-primary",
  appraiser: "bg-solana/10 text-solana",
  lawyer: "bg-success/10 text-success",
  notary: "bg-warning/10 text-warning",
  admin: "bg-destructive/10 text-destructive",
};

export default function ParticipantsPage() {
  const t = useTranslations("participants");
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

  return (
    <ListPage
      title={t("title")}
      description={t("description")}
      toolbar={
        <>
          <Tabs value={roleFilter} onValueChange={(v) => setRoleFilter(v as RoleFilter)}>
            <TabsList>
              <TabsTrigger value="all">{t("all")}</TabsTrigger>
              <TabsTrigger value="verifier">{t("verifier")}</TabsTrigger>
              <TabsTrigger value="appraiser">{t("appraiser")}</TabsTrigger>
              <TabsTrigger value="lawyer">{t("lawyer")}</TabsTrigger>
              <TabsTrigger value="notary">{t("notary")}</TabsTrigger>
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
      emptyTitle={t("empty")}
      emptyDescription={t("emptyDescription")}
      pagination={pagination}
      page={page}
      onPageChange={setPage}
    >
      {items.map((user) => (
        <ParticipantCard key={user.wallet} user={user} />
      ))}
    </ListPage>
  );
}

function ParticipantCard({ user }: { user: User }) {
  return (
    <Card className="transition-colors hover:bg-muted/50">
      <CardContent className="flex items-center gap-4 p-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <span className="text-sm font-semibold text-primary">
            {(user.name || user.email)?.[0]?.toUpperCase() ?? "?"}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{user.name || user.email}</p>
            <Badge className={ROLE_COLORS[user.role]}>{user.role}</Badge>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            {user.name && (
              <>
                <Mail className="size-3 shrink-0" />
                <span className="truncate">{user.email}</span>
              </>
            )}
            <Wallet className="size-3 shrink-0" />
            <span className="truncate font-mono">
              {user.wallet.slice(0, 8)}...{user.wallet.slice(-4)}
            </span>
            <CopyButton text={user.wallet} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
