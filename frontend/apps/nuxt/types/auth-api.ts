export type AuthApiErrorId =
  | "error.auth.email_required"
  | "error.auth.password_required"
  | "error.auth.invalid_totp"
  | "error.auth.demo_totp_disabled";

export type LoginResponse =
  | {
      ok: true;
      session: {
        identityId: string;
        email: string;
        aal: "aal1" | "aal2";
        roles?: string[];
      };
    }
  | { ok: false; error: { id: AuthApiErrorId | string } };

export type StepUpResponse =
  | { ok: true; aal: "aal2"; validForSeconds: number }
  | { ok: false; error: { id: AuthApiErrorId | string } };
