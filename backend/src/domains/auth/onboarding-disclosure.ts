/** Server-provided copy for Story 1 checklist: what identity data is collected and why (FE can render or mirror). */
export const onboardingDataCollectionDisclosure = {
  version: "2026-03-28",
  summary:
    "Slide collects the minimum data needed to recognize your account, secure access, and link your on-chain wallet for product features.",
  categories: [
    {
      id: "account",
      title: "Account & sign-in",
      collected: ["Email address", "Authenticator secret (TOTP) if you choose simple sign-in"],
      purpose: "Create and recover your account, issue sessions, and send security-related notices.",
    },
    {
      id: "wallet",
      title: "Wallet",
      collected: ["Solana wallet public address", "Wallet type (custodial vs external)"],
      purpose: "Bind your identity to on-chain actions such as assets and agreements.",
    },
    {
      id: "session",
      title: "Session",
      collected: ["Opaque session token", "Expiry time"],
      purpose: "Keep you signed in until logout or expiry without re-entering credentials each visit.",
    },
  ],
  errors:
    "If sign-in or onboarding services fail, the API returns a short error message suitable for display — not raw stack traces.",
} as const;
