import type { Metadata } from "next";
import { locales } from "@/i18n/config";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://decentraphon.com";

interface CreateMetadataOptions {
  title: string;
  description: string;
  path: string;
  locale: string;
}

export function createMetadata({
  title,
  description,
  path,
  locale,
}: CreateMetadataOptions): Metadata {
  const languages: Record<string, string> = {};
  for (const loc of locales) {
    languages[loc] = `${BASE_URL}/${loc}${path}`;
  }

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/${locale}${path}`,
      languages,
    },
    openGraph: {
      title,
      description,
      locale,
      type: "website",
      siteName: "Slice",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
