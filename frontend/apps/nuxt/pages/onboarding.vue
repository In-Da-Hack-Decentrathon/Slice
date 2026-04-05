<script setup lang="ts">
const route = useRoute();
const router = useRouter();
const { isComplete, completeOnboarding } = useOnboardingState();

const acknowledged = ref(false);
const pending = ref(false);
const errorMessage = ref<string | null>(null);

function redirectAfterOnboarding() {
  const r = route.query.redirect;
  const target =
    typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? r : "/";
  return router.replace(target);
}

onMounted(() => {
  if (isComplete.value) {
    void redirectAfterOnboarding();
  }
});

async function onContinue() {
  errorMessage.value = null;
  if (!acknowledged.value) {
    errorMessage.value = "Please confirm you have read the privacy note above.";
    return;
  }
  pending.value = true;
  try {
    await completeOnboarding();
    await redirectAfterOnboarding();
  } catch (e) {
    errorMessage.value =
      e instanceof Error ? e.message : "Something went wrong. Please try again.";
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <div class="page">
    <header class="hero">
      <p class="eyebrow">Decentraphon · Story 1</p>
      <h1>Welcome</h1>
      <p class="lede">
        A short onboarding step so the demo can recognize return visits on
        <strong>this browser</strong> and explain what is stored locally.
      </p>
    </header>

    <main class="card">
      <h2>Privacy &amp; data</h2>
      <ul class="privacy-list">
        <li>
          We assign a random <strong>visitor ID</strong> and save it together
          with your onboarding completion time in
          <strong>browser local storage</strong> only (device-bound session for
          this MVP demo — no account server).
        </li>
        <li>
          We do <strong>not</strong> collect your name, email, or wallet in this
          step. Later flows may ask for more; this screen is only for storage
          transparency.
        </li>
        <li>
          You can <strong>sign out</strong> from the home screen anytime; that
          clears saved onboarding state so you see this flow again.
        </li>
      </ul>

      <label class="ack">
        <input v-model="acknowledged" type="checkbox" />
        <span>I understand what is stored and why.</span>
      </label>

      <div v-if="errorMessage" class="alert" role="alert">
        <p>{{ errorMessage }}</p>
        <button type="button" class="btn secondary" @click="errorMessage = null">
          Dismiss
        </button>
      </div>

      <div class="actions">
        <button
          type="button"
          class="btn primary"
          :disabled="pending"
          @click="onContinue"
        >
          {{ pending ? "Saving…" : "Continue" }}
        </button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  margin: 0 auto;
  max-width: min(40rem, 100%);
  padding: 2.5rem 1.5rem 3rem;
  font-family:
    system-ui,
    -apple-system,
    "Segoe UI",
    Roboto,
    sans-serif;
  line-height: 1.55;
  color: #0f172a;
  background: linear-gradient(160deg, #f8fafc 0%, #e2e8f0 100%);
}

.hero {
  margin-bottom: 1.5rem;
}

.eyebrow {
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
}

h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(1.75rem, 4vw, 2.1rem);
  font-weight: 700;
}

.lede {
  margin: 0;
  color: #334155;
  font-size: 1.02rem;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 1.35rem 1.4rem 1.5rem;
  box-shadow:
    0 1px 2px rgb(15 23 42 / 6%),
    0 4px 12px rgb(15 23 42 / 6%);
  border: 1px solid rgb(226 232 240 / 0.9);
}

.card h2 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
  font-weight: 600;
}

.privacy-list {
  margin: 0 0 1.1rem;
  padding-left: 1.2rem;
  color: #334155;
  font-size: 0.95rem;
}

.privacy-list li {
  margin-bottom: 0.55rem;
}

.ack {
  display: flex;
  gap: 0.55rem;
  align-items: flex-start;
  font-size: 0.95rem;
  color: #0f172a;
  cursor: pointer;
  margin-bottom: 1rem;
}

.ack input {
  margin-top: 0.25rem;
}

.alert {
  padding: 0.75rem 0.9rem;
  border-radius: 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #7f1d1d;
  font-size: 0.92rem;
  margin-bottom: 1rem;
}

.alert p {
  margin: 0 0 0.5rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.btn {
  font: inherit;
  padding: 0.55rem 1.1rem;
  border-radius: 8px;
  border: 1px solid transparent;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.btn.primary {
  background: #0f172a;
  color: #fff;
}

.btn.secondary {
  background: #fff;
  color: #0f172a;
  border-color: #cbd5e1;
}
</style>
