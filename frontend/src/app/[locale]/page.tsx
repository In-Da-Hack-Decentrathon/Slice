import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { createMetadata } from "@/lib/seo/metadata";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return createMetadata({
    title: t("title"),
    description: t("subtitle"),
    path: "",
    locale,
  });
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Slice",
  description: "Real World Asset Tokenization on Solana",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
};

export default function LandingPage() {
  const t = useTranslations();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="flex min-h-screen flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl text-center">
          <div className="mb-6 flex justify-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-2xl">
              D
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            {t("home.title")}
          </h1>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">
            {t("home.subtitle")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" asChild>
              <Link href="/dashboard">{t("nav.dashboard")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/assets">{t("nav.assets")}</Link>
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}
