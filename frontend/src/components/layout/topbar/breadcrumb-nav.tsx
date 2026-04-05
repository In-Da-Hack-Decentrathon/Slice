"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Fragment } from "react";

const segmentLabels: Record<string, string> = {
  dashboard: "nav.dashboard",
  assets: "nav.assets",
  deals: "nav.agreements",
  reviews: "nav.reviews",
  create: "common.create",
  profile: "nav.profile",
  wallet: "nav.wallet",
  keys: "nav.keys",
  kyc: "nav.kyc",
  verify: "nav.verify",
};

export function BreadcrumbNav() {
  const pathname = usePathname();
  const t = useTranslations();

  // Remove locale prefix
  const stripped = pathname.replace(/^\/[a-z]{2}/, "");
  const segments = stripped.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;
          const href = "/" + segments.slice(0, index + 1).join("/");
          const labelKey = segmentLabels[segment];
          const label = labelKey ? t(labelKey) : segment;

          return (
            <Fragment key={href}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={href}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
