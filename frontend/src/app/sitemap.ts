import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://decentraphon.com";

const publicRoutes = [
  "",
  "/auth/login",
  "/auth/register",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const route of publicRoutes) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const loc of locales) {
        alternates[loc] = `${BASE_URL}/${loc}${route}`;
      }

      entries.push({
        url: `${BASE_URL}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: route === "" ? 1.0 : 0.8,
        alternates: { languages: alternates },
      });
    }
  }

  return entries;
}
