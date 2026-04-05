"use client";

import {
  LayoutDashboard,
  Package,
  Handshake,
  ClipboardCheck,
  User,
  Wallet,
  Key,
  ArrowRightLeft,
  Scale,
  Gavel,
  BarChart3,
  FileCheck,
  Store,
  Vault,
  Banknote,
  Users,
  Search,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { SliceLogo } from "@/components/ui/slice-logo";
import type { Role } from "@/domains/identity/entities/user";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";

interface NavItem {
  key: string;
  href: string;
  icon: LucideIcon;
  roles?: Role[];
}

const mainNav: NavItem[] = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "assets", href: "/assets", icon: Package },
  { key: "deals", href: "/deals", icon: Handshake },
  { key: "transfers", href: "/transfers", icon: ArrowRightLeft },
  { key: "vaults", href: "/vaults", icon: Vault },
  { key: "auctions", href: "/auctions", icon: Banknote },
  { key: "market", href: "/market", icon: Store },
  { key: "participants", href: "/market/participants", icon: Users },
  { key: "explorer", href: "/explorer", icon: Search },
];

const professionalNav: NavItem[] = [
  { key: "reviews", href: "/assets/reviews", icon: ClipboardCheck, roles: ["verifier"] },
  { key: "appraisals", href: "/appraisals", icon: BarChart3, roles: ["appraiser"] },
  { key: "legal", href: "/legal", icon: FileCheck, roles: ["lawyer"] },
  { key: "notary", href: "/notary", icon: Scale, roles: ["notary"] },
  { key: "notaryRounds", href: "/notary/rounds", icon: Gavel, roles: ["notary"] },
];

const adminNav: NavItem[] = [
  { key: "adminUsers", href: "/admin/users", icon: Users, roles: ["admin"] },
];

const accountNav: NavItem[] = [
  { key: "profile", href: "/profile", icon: User },
  { key: "wallet", href: "/profile/wallet", icon: Wallet },
  { key: "keys", href: "/profile/keys", icon: Key },
];

export function AppSidebar() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const { role } = useAuth();

  function isActive(href: string) {
    const stripped = pathname.replace(/^\/[a-z]{2}/, "");
    if (href === "/dashboard") return stripped === "/dashboard";
    return stripped.startsWith(href);
  }

  function isVisible(item: NavItem) {
    if (!item.roles) return true;
    return role === "admin" || item.roles.includes(role);
  }

  function renderNav(items: NavItem[]) {
    const visible = items.filter(isVisible);
    if (visible.length === 0) return null;
    return (
      <SidebarMenu>
        {visible.map(({ key, href, icon: Icon }) => (
          <SidebarMenuItem key={key}>
            <SidebarMenuButton asChild isActive={isActive(href)}>
              <Link href={href}>
                <Icon />
                <span>{t(key)}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    );
  }

  const profNav = renderNav(professionalNav);
  const admNav = renderNav(adminNav);

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <SliceLogo className="size-8 shrink-0" />
          <span className="font-semibold text-lg group-data-[collapsible=icon]:hidden">
            {tc("appName")}
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("sectionMain")}</SidebarGroupLabel>
          <SidebarGroupContent>
            {renderNav(mainNav)}
          </SidebarGroupContent>
        </SidebarGroup>

        {profNav && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("sectionProfessional")}</SidebarGroupLabel>
            <SidebarGroupContent>
              {profNav}
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {admNav && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("sectionAdmin")}</SidebarGroupLabel>
            <SidebarGroupContent>
              {admNav}
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        <SidebarGroup>
          <SidebarGroupLabel>{t("sectionAccount")}</SidebarGroupLabel>
          <SidebarGroupContent>
            {renderNav(accountNav)}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 group-data-[collapsible=icon]:hidden">
        <p className="text-xs text-muted-foreground">
          {tc("poweredBy")}
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
