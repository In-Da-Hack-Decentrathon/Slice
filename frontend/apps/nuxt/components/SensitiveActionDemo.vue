<script setup lang="ts">
const { t } = useAuthI18n();
const { isSignedIn, canUseElevatedSession } = useAuthSession();

const demoDone = ref(false);

function runSensitive() {
  demoDone.value = false;
  if (!isSignedIn.value) return;
  if (!canUseElevatedSession.value) {
    void navigateTo({
      path: "/auth/step-up",
      query: { redirect: "/" },
    });
    return;
  }
  demoDone.value = true;
}
</script>

<template>
  <div class="demo">
    <h3>{{ t("demo.sensitiveTitle") }}</h3>
    <p class="body">{{ t("demo.sensitiveBody") }}</p>
    <p v-if="!isSignedIn" class="hint" role="note">{{ t("demo.needLogin") }}</p>
    <p
      v-else-if="!canUseElevatedSession"
      class="hint"
      role="note"
    >
      {{ t("demo.needStepUp") }}
      <NuxtLink class="link" to="/auth/step-up?redirect=/">{{
        t("demo.goStepUp")
      }}</NuxtLink>
    </p>
    <p
      v-else-if="demoDone"
      class="ok"
      role="status"
      data-testid="sensitive-demo-success"
    >
      {{ t("demo.success") }}
    </p>
    <button
      type="button"
      class="btn"
      data-testid="sensitive-demo-cta"
      :disabled="!isSignedIn"
      @click="runSensitive"
    >
      {{ t("demo.sensitiveCta") }}
    </button>
  </div>
</template>

<style scoped>
.demo {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px dashed rgb(203 213 225);
}

h3 {
  margin: 0 0 0.35rem;
  font-size: 1rem;
  color: #0f172a;
}

.body {
  margin: 0 0 0.65rem;
  font-size: 0.9rem;
  color: #475569;
}

.hint {
  margin: 0 0 0.65rem;
  font-size: 0.88rem;
  color: #64748b;
}

.ok {
  margin: 0 0 0.65rem;
  font-size: 0.88rem;
  color: #166534;
}

.link {
  color: #0369a1;
  margin-left: 0.25rem;
}

.btn {
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  border: 1px solid #0f172a;
  background: #0f172a;
  color: #fff;
  font-size: 0.9rem;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
