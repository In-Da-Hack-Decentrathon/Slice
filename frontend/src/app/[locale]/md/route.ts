import { locales } from "@/i18n/config";
import { getPublicPagePaths } from "@/lib/seo/markdown";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> }
) {
  const { locale } = await params;

  if (!locales.includes(locale as (typeof locales)[number])) {
    return new Response("# 404 Not Found\n\nInvalid locale.", {
      status: 404,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }

  const paths = getPublicPagePaths();

  const lines = [
    `# Slice — Markdown Pages (${locale})`,
    "",
    "Public pages available in markdown format for AI agents.",
    "",
    "## Pages",
    "",
    ...paths.map((p) => {
      const label = p || "Home";
      const url = `/${locale}/md/${p}`;
      return `- [${label}](${url})`;
    }),
    "",
    "## Other Locales",
    "",
    ...locales
      .filter((l) => l !== locale)
      .map((l) => `- [${l}](/${l}/md/)`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
}
