<script setup lang="ts">
const { t } = useAuthI18n();
</script>

<template>
  <nav class="auth-nav" aria-label="Auth pages">
    <NuxtLink to="/">Home</NuxtLink>
    <NuxtLink to="/auth/login">{{ t("nav.login") }}</NuxtLink>
    <NuxtLink to="/auth/register">{{ t("nav.register") }}</NuxtLink>
    <NuxtLink to="/auth/recovery">{{ t("nav.recovery") }}</NuxtLink>
    <NuxtLink to="/auth/step-up">{{ t("nav.stepUp") }}</NuxtLink>
  </nav>
</template>

<style scoped>
.auth-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  margin-bottom: 1.25rem;
  font-size: 0.88rem;
}

.auth-nav a {
  color: #0369a1;
  text-decoration: none;
}

.auth-nav a:hover {
  text-decoration: underline;
}
</style>
