<script setup lang="ts">
const { t } = useAuthI18n();
const { session, isSignedIn, stepUpValid, logout } = useAuthSession();

function onLogout() {
  logout();
}
</script>

<template>
  <div class="panel" role="region" :aria-label="t('nav.login')">
    <template v-if="isSignedIn">
      <p class="line">
        <strong>{{ stepUpValid ? t("session.l3") : t("session.l2") }}</strong>
        <span class="email">{{ session.email }}</span>
      </p>
      <p v-if="stepUpValid" class="meta">{{ t("session.aal2") }}</p>
      <p
        v-else-if="session.aal === 'aal2' && session.stepUpExpiresAt"
        class="meta"
        aria-live="polite"
      >
        {{ t("session.l3Expired") }}
      </p>
      <p v-else class="meta">{{ t("session.aal1") }}</p>
      <button type="button" class="btn ghost" @click="onLogout">
        {{ t("session.logout") }}
      </button>
    </template>
    <p v-else class="guest">{{ t("session.guest") }}</p>
  </div>
</template>

<style scoped>
.panel {
  padding: 0.75rem 0;
  border-bottom: 1px solid rgb(226 232 240 / 0.95);
  margin-bottom: 1rem;
}

.line {
  margin: 0 0 0.25rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.75rem;
  align-items: baseline;
  color: #0f172a;
}

.email {
  font-size: 0.9rem;
  color: #475569;
}

.meta {
  margin: 0 0 0.65rem;
  font-size: 0.82rem;
  color: #64748b;
}

.guest {
  margin: 0;
  font-size: 0.9rem;
  color: #64748b;
}

.btn {
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
  padding: 0.4rem 0.75rem;
  font-size: 0.85rem;
}

.btn.ghost {
  background: transparent;
  color: #475569;
  border: 1px solid #cbd5e1;
}
</style>
