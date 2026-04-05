import { render, type RenderOptions } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "@/components/providers/theme-provider";
import type { ReactElement } from "react";
import enMessages from "@/messages/en";

type CustomRenderOptions = RenderOptions & {
  locale?: string;
  messages?: Record<string, unknown>;
};

export function renderWithProviders(
  ui: ReactElement,
  {
    locale = "en",
    messages = enMessages,
    ...options
  }: CustomRenderOptions = {}
) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <ThemeProvider defaultTheme="light">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </ThemeProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...options });
}
