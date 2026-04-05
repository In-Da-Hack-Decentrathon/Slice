import { locales } from "@/i18n/config";
import { isPrivatePage, generatePageMarkdown } from "@/lib/seo/markdown";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; path: string[] }> }
) {
  const { locale, path } = await params;
  const pagePath = path.join("/");

  if (!locales.includes(locale as (typeof locales)[number])) {
    return new Response("# 404 Not Found\n\nInvalid locale.", {
      status: 404,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }

  if (isPrivatePage(pagePath)) {
    return new Response(
      "# 403 Forbidden\n\nThis page is not available for public access.\n\nPrivate pages (dashboard, assets, deals, profile, kyc) require authentication.",
      {
        status: 403,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      }
    );
  }

  const messages = (await import(`@/messages/${locale}`)).default;
  const md = generatePageMarkdown(pagePath, messages, locale);

  if (!md) {
    return new Response(
      `# 404 Not Found\n\nPage "${pagePath}" does not have a markdown version.\n\nSee [index](/${locale}/md/) for available pages.`,
      {
        status: 404,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      }
    );
  }

  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
}
