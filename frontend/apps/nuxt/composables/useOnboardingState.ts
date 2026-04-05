export const ONBOARDING_STORAGE_KEY = "decentraphon_onboarding_v1";

export type OnboardingRecognitionModel = "device-local";

export interface OnboardingRecord {
  version: 1;
  visitorId: string;
  completedAt: string;
  recognitionModel: OnboardingRecognitionModel;
}

function newVisitorId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `v_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

function readRecordFromStorage(): OnboardingRecord | null {
  if (import.meta.server) return null;
  try {
    const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingRecord;
    if (parsed?.version !== 1 || typeof parsed.visitorId !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function useOnboardingState() {
  const record = useState<OnboardingRecord | null>(
    "decentraphon-onboarding-record",
    () => null,
  );
  const storageHydrated = useState(
    "decentraphon-onboarding-hydrated",
    () => false,
  );

  if (import.meta.client && !storageHydrated.value) {
    record.value = readRecordFromStorage();
    storageHydrated.value = true;
  }

  const isComplete = computed(() => record.value !== null);

  function clearRecord() {
    record.value = null;
    if (import.meta.server) return;
    try {
      localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  /**
   * Persists onboarding completion (simulated async step + storage write).
   * Surfaces storage / quota errors for actionable UI.
   */
  async function completeOnboarding(): Promise<void> {
    if (import.meta.server) {
      throw new Error("Onboarding is only available in the browser.");
    }
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 280);
    });
    const next: OnboardingRecord = {
      version: 1,
      visitorId: record.value?.visitorId ?? newVisitorId(),
      completedAt: new Date().toISOString(),
      recognitionModel: "device-local",
    };
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      if (name === "QuotaExceededError") {
        throw new Error(
          "Your browser storage is full or unavailable. Free space or turn off private mode, then try again.",
        );
      }
      if (name === "SecurityError") {
        throw new Error(
          "This page cannot write to storage (often blocked in private windows). Use a normal window or allow storage for this site.",
        );
      }
      throw new Error(
        "We could not save your onboarding state. Check browser settings and try again.",
      );
    }
    record.value = next;
  }

  function resetOnboarding() {
    clearRecord();
    storageHydrated.value = true;
  }

  return {
    record,
    isComplete,
    completeOnboarding,
    resetOnboarding,
    newVisitorId,
  };
}
