/** Stable, privacy-safe messages for auth endpoints (no account enumeration on login/verify). */
export const AUTH_WIRE = {
  loginTotpFailed: "Invalid email or verification code",
  verifyTotpFailed: "Invalid email or verification code",
  loginWeb3Failed: "Wallet sign-in could not be completed. Try again or register.",
  sessionInvalid: "Invalid or expired session",
} as const;
