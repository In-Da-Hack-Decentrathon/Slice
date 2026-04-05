export type Aal = "aal1" | "aal2";

export interface AuthSessionState {
  identityId: string | null;
  email: string | null;
  aal: Aal;
  /** Epoch ms — AAL2 valid until (step-up TTL from BFF / Kratos policy). */
  stepUpExpiresAt: number | null;
  /** Mock BFF / future IdP claims; mirrored to cookie for Nitro notary routes. */
  roles: string[];
}

const STORAGE_KEY = "decentraphon.auth.session";

const emptySession = (): AuthSessionState => ({
  identityId: null,
  email: null,
  aal: "aal1",
  stepUpExpiresAt: null,
  roles: [],
});

function readStored(): AuthSessionState {
  if (import.meta.server) return emptySession();
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return emptySession();
    const p = JSON.parse(raw) as Partial<AuthSessionState>;
    const roles = Array.isArray(p.roles)
      ? p.roles.filter((r): r is string => typeof r === "string")
      : [];
    return {
      identityId: typeof p.identityId === "string" ? p.identityId : null,
      email: typeof p.email === "string" ? p.email : null,
      aal: p.aal === "aal2" ? "aal2" : "aal1",
      stepUpExpiresAt:
        typeof p.stepUpExpiresAt === "number" ? p.stepUpExpiresAt : null,
      roles,
    };
  } catch {
    return emptySession();
  }
}

function writeStored(s: AuthSessionState) {
  if (import.meta.server) return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function initialSession(): AuthSessionState {
  if (import.meta.server) return emptySession();
  return readStored();
}

export function useAuthSession() {
  const session = useState<AuthSessionState>("auth.session", initialSession);

  function persist(next: AuthSessionState) {
    session.value = next;
    writeStored(next);
  }

  const isSignedIn = computed(() => session.value.identityId != null);

  const isNotary = computed(() => session.value.roles.includes("notary"));

  const stepUpValid = computed(() => {
    const exp = session.value.stepUpExpiresAt;
    if (session.value.aal !== "aal2" || exp == null) return false;
    return Date.now() < exp;
  });

  /** L3-sensitive UI may proceed */
  const canUseElevatedSession = computed(
    () => isSignedIn.value && stepUpValid.value,
  );

  function applyLogin(payload: {
    identityId: string;
    email: string;
    aal: Aal;
    roles?: string[];
  }) {
    const roles =
      Array.isArray(payload.roles) && payload.roles.length > 0
        ? payload.roles.filter((r) => typeof r === "string")
        : [];
    persist({
      identityId: payload.identityId,
      email: payload.email,
      aal: payload.aal,
      stepUpExpiresAt: null,
      roles,
    });
  }

  function applyStepUp(validForSeconds: number) {
    const stepUpExpiresAt = Date.now() + validForSeconds * 1000;
    persist({
      ...session.value,
      aal: "aal2",
      stepUpExpiresAt,
      roles: session.value.roles ?? [],
    });
  }

  function logout() {
    persist(emptySession());
  }

  return {
    session,
    isSignedIn,
    isNotary,
    stepUpValid,
    canUseElevatedSession,
    applyLogin,
    applyStepUp,
    logout,
  };
}
