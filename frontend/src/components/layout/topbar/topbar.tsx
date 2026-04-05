"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import { UserMenu } from "@/domains/identity/components/user-menu";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { BreadcrumbNav } from "./breadcrumb-nav";
import { Search } from "lucide-react";

export function TopBar() {
  const router = useRouter();
  const t = useTranslations("explorer");
  const [query, setQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/explorer?q=${encodeURIComponent(q)}`);
    setQuery("");
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <BreadcrumbNav />
      <form onSubmit={handleSearch} className="ml-auto mr-2 hidden md:block">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("placeholder")}
            className="h-8 w-56 pl-8 text-xs font-mono lg:w-72"
          />
        </div>
      </form>
      <div className="flex items-center gap-1">
        <div className="hidden sm:block">
          <WalletMultiButton />
        </div>
        <ThemeSwitcher />
        <LocaleSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
