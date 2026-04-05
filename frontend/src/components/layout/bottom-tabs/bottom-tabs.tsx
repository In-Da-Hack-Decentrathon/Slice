"use client";

import {
  LayoutDashboard,
  Package,
  Handshake,
  User,
  BarChart3,
  FileCheck,
  Scale,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import type { Role } from "@/domains/identity/entities/user";

interface TabItem {
  key: string;
  href: string;
  icon: LucideIcon;
  roles?: Role[];
}

/** Default tabs shown to all users */
const baseTabs: TabItem[] = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "assets", href: "/assets", icon: Package },
  { key: "deals", href: "/deals", icon: Handshake },
];

/** Role-specific middle tab (only one shown, by priority) */
const roleTabs: TabItem[] = [
  { key: "appraisals", href: "/appraisals", icon: BarChart3, roles: ["appraiser"] },
  { key: "legal", href: "/legal", icon: FileCheck, roles: ["lawyer"] },
  { key: "notary", href: "/notary", icon: Scale, roles: ["notary"] },
];

const profileTab: TabItem = { key: "profile", href: "/profile", icon: User };

export function BottomTabs() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const { role } = useAuth();

  function isActive(href: string) {
    const stripped = pathname.replace(/^\/[a-z]{2}/, "");
    if (href === "/dashboard") return stripped === "/dashboard";
    return stripped.startsWith(href);
  }

  // Pick role-specific tab (first match) or none
  const roleTab = roleTabs.find(
    (tab) => role === "admin" || tab.roles?.includes(role),
  );

  const tabs = [...baseTabs, ...(roleTab ? [roleTab] : []), profileTab];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background md:hidden">
      <div className="flex h-16 items-center justify-around">
        {tabs.map(({ key, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={key}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 text-xs transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="size-5" />
              <span>{t(key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
