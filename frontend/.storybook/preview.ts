import type { Preview } from "@storybook/nextjs-vite";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "../src/components/providers/theme-provider";
import { TooltipProvider } from "../src/components/ui/tooltip";
import React from "react";
import "../src/app/globals.css";

import enMessages from "../src/messages/en";
import ruMessages from "../src/messages/ru";
import kkMessages from "../src/messages/kk";

const messages: Record<string, typeof enMessages> = {
  en: enMessages,
  ru: ruMessages,
  kk: kkMessages,
};

const preview: Preview = {
  globalTypes: {
    locale: {
      description: "Internationalization locale",
      toolbar: {
        title: "Locale",
        icon: "globe",
        items: [
          { value: "en", title: "English" },
          { value: "ru", title: "Русский" },
          { value: "kk", title: "Қазақша" },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: "Theme",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
          { value: "hc-light", title: "HC Light" },
          { value: "hc-dark", title: "HC Dark" },
          { value: "sepia", title: "Sepia" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    locale: "en",
    theme: "light",
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals["theme"] as string) || "light";
      const locale = (context.globals["locale"] as string) || "en";
      return React.createElement(
        ThemeProvider,
        { defaultTheme: theme as "light" },
        React.createElement(
          NextIntlClientProvider,
          { locale, messages: messages[locale] },
          React.createElement(
            TooltipProvider,
            null,
            React.createElement(Story)
          )
        )
      );
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      viewports: {
        mobile: {
          name: "Mobile",
          styles: { width: "375px", height: "812px" },
        },
        tablet: {
          name: "Tablet",
          styles: { width: "768px", height: "1024px" },
        },
        desktop: {
          name: "Desktop",
          styles: { width: "1280px", height: "800px" },
        },
      },
    },
  },
};

export default preview;
