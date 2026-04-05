<script setup lang="ts">
import type { AuthLocale } from "~/utils/authMessages";

const { locale, authLocales, setLocale, t } = useAuthI18n();

const labels: Record<AuthLocale, string> = {
  en: "English",
  es: "Español",
};
</script>

<template>
  <div class="locale-row">
    <label for="auth-locale">{{ t("locale.label") }}</label>
    <select
      id="auth-locale"
      :value="locale"
      class="select"
      @change="
        setLocale(($event.target as HTMLSelectElement).value as AuthLocale)
      "
    >
      <option v-for="loc in authLocales" :key="loc" :value="loc">
        {{ labels[loc] }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.locale-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  font-size: 0.9rem;
  color: #475569;
}

.select {
  font: inherit;
  padding: 0.35rem 0.5rem;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #fff;
}
</style>
