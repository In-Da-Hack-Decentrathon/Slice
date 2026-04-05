<script setup lang="ts">
import type { StepUpResponse } from "~/types/auth-api";

const route = useRoute();
const { t, te } = useAuthI18n();
const { isSignedIn, applyStepUp } = useAuthSession();

useHead({ title: computed(() => t("stepUp.title")) });

const { data: demoInfo } = await useFetch<{ demoTotpActive: boolean }>(
  "/api/auth/demo-info",
  { server: false },
);

const ledeText = computed(() => {
  if (!demoInfo.value?.demoTotpActive) return t("stepUp.lede");
  return `${t("stepUp.lede")} ${t("stepUp.ledeDemoSuffix")}`;
});

const code = ref("");
const pending = ref(false);
const errorMessage = ref<string | null>(null);
const errorAlertRef = ref<HTMLElement | null>(null);

watch(errorMessage, async (msg) => {
  if (!msg) return;
  await nextTick();
  errorAlertRef.value?.focus();
});

function redirectTarget() {
  const r = route.query.redirect;
  if (typeof r === "string" && r.startsWith("/") && !r.startsWith("//")) {
    return r;
  }
  return "/";
}

onMounted(() => {
  if (!isSignedIn.value) {
    void navigateTo({
      path: "/auth/login",
      query: { redirect: route.fullPath },
    });
    return;
  }
  void nextTick(() => {
    document.getElementById("auth-step-up-heading")?.focus();
  });
});

async function onSubmit() {
  errorMessage.value = null;
  pending.value = true;
  try {
    const res = await $fetch<StepUpResponse>("/api/auth/step-up", {
      method: "POST",
      body: { code: code.value },
    });
    if (!res.ok) {
      errorMessage.value = te(res.error.id);
      return;
    }
    applyStepUp(res.validForSeconds);
    await navigateTo(redirectTarget());
  } catch {
    errorMessage.value = t("error.generic");
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <div class="page">
    <header class="hero">
      <p class="eyebrow">Ory Kratos · STA-89 · L3</p>
      <h1 id="auth-step-up-heading" tabindex="-1">{{ t("stepUp.title") }}</h1>
      <p class="lede">{{ ledeText }}</p>
    </header>

    <main class="card">
      <ClientOnly>
        <AuthLocaleSelect />
        <AuthNav />
        <form class="form" @submit.prevent="onSubmit">
          <label class="field">
            <span>{{ t("stepUp.code") }}</span>
            <input
              v-model="code"
              data-testid="auth-step-up-code"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="12"
              required
            />
          </label>
          <div
            v-if="errorMessage"
            ref="errorAlertRef"
            tabindex="-1"
            class="alert"
            role="alert"
          >
            {{ errorMessage }}
          </div>
          <button
            type="submit"
            class="btn primary"
            data-testid="auth-step-up-submit"
            :disabled="pending"
          >
            {{ pending ? t("stepUp.pending") : t("stepUp.submit") }}
          </button>
        </form>
      </ClientOnly>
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
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  margin: 0 0 0.35rem;
}

h1 {
  margin: 0 0 0.5rem;
  font-size: 1.65rem;
}

.lede {
  margin: 0;
  color: #475569;
  font-size: 0.98rem;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 1.5rem 1.35rem;
  border: 1px solid rgb(226 232 240 / 0.95);
  box-shadow: 0 4px 12px rgb(15 23 42 / 6%);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.9rem;
  color: #334155;
}

.field input {
  font: inherit;
  padding: 0.5rem 0.65rem;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
}

.alert {
  padding: 0.55rem 0.65rem;
  border-radius: 8px;
  background: #fef2f2;
  color: #991b1b;
  font-size: 0.9rem;
}

.btn {
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
  padding: 0.55rem 1rem;
  border: 1px solid transparent;
  align-self: flex-start;
}

.btn.primary {
  background: #0f172a;
  color: #fff;
}

.btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
</style>
