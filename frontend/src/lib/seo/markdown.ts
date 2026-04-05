import { locales } from "@/i18n/config";

interface Messages {
  home?: { title?: string; subtitle?: string };
  auth?: {
    login?: { title?: string; email?: string; noAccount?: string; registerLink?: string };
    register?: { title?: string; email?: string; hasAccount?: string; loginLink?: string };
  };
  common?: { appName?: string };
  nav?: Record<string, string>;
}

const publicPages: Record<string, (messages: Messages, locale: string) => string> = {
  "": (m, locale) => {
    const alternates = locales
      .filter((l) => l !== locale)
      .map((l) => `  ${l}: /${l}`)
      .join("\n");

    return `---
title: "${m.home?.title ?? "Slice"}"
description: "${m.home?.subtitle ?? ""}"
locale: ${locale}
url: /${locale}
alternates:
${alternates}
---

# ${m.home?.title ?? "Slice"}

${m.home?.subtitle ?? ""}

## Quick Links

- [Sign In](/${locale}/auth/login)
- [Create Account](/${locale}/auth/register)
`;
  },

  "auth/login": (m, locale) => {
    const alternates = locales
      .filter((l) => l !== locale)
      .map((l) => `  ${l}: /${l}/auth/login`)
      .join("\n");

    return `---
title: "${m.auth?.login?.title ?? "Sign In"}"
description: "Sign in to Slice"
locale: ${locale}
url: /${locale}/auth/login
alternates:
${alternates}
---

# ${m.auth?.login?.title ?? "Sign In"}

Sign in to your Slice account using TOTP (authenticator app) or Web3 wallet (Phantom, Solflare).

## Authentication Methods

### TOTP (Simple User)
1. Enter your email address
2. Enter the 6-digit code from your authenticator app
3. Access your dashboard

### Web3 Wallet
1. Connect your Solana wallet
2. Sign the authentication message
3. Access your dashboard

## Links

- [Create Account](/${locale}/auth/register)
- [Home](/${locale})
`;
  },

  "auth/register": (m, locale) => {
    const alternates = locales
      .filter((l) => l !== locale)
      .map((l) => `  ${l}: /${l}/auth/register`)
      .join("\n");

    return `---
title: "${m.auth?.register?.title ?? "Create Account"}"
description: "Create a Slice account"
locale: ${locale}
url: /${locale}/auth/register
alternates:
${alternates}
---

# ${m.auth?.register?.title ?? "Create Account"}

Create your Slice account to tokenize real-world assets on Solana.

## Registration Methods

### TOTP (Simple User)
1. Enter your email address
2. A custodial Solana wallet will be created for you
3. Scan the QR code with your authenticator app
4. Verify the 6-digit code
5. Complete KYC verification

### Web3 Wallet
1. Connect your existing Solana wallet (Phantom, Solflare)
2. Enter your email address
3. Complete KYC verification

## Links

- [Sign In](/${locale}/auth/login)
- [Home](/${locale})
`;
  },
};

const PRIVATE_PREFIXES = ["dashboard", "assets", "deals", "profile", "kyc"];

export function isPrivatePage(pagePath: string): boolean {
  return PRIVATE_PREFIXES.some((p) => pagePath.startsWith(p));
}

export function generatePageMarkdown(
  pagePath: string,
  messages: Messages,
  locale: string
): string | null {
  const generator = publicPages[pagePath];
  if (!generator) return null;
  return generator(messages, locale);
}

export function getPublicPagePaths(): string[] {
  return Object.keys(publicPages);
}
