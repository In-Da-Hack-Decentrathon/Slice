import { isAuthDemoTotpAllowed } from "../../utils/authDemoTotp";

/** Whether the mock step-up endpoint accepts the fixed demo TOTP (for UI copy only). */
export default defineEventHandler((event) => {
  return { demoTotpActive: isAuthDemoTotpAllowed(event) };
});
