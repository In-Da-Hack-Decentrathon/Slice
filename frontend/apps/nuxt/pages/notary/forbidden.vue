<script setup lang="ts">
useHead({ title: "Notary access" });
</script>

<template>
  <div class="wrap">
    <h1>Notary area</h1>
    <p class="lede">
      This section is only available to notaries. The server returns
      <code>403</code>
      for the same condition; this page matches that policy on the client route
      guard (STA-96).
    </p>
    <p class="hint">
      Mock BFF: log in or register with an address like
      <code>notary@example.com</code>
      to receive the <code>notary</code> role, then open the hub again. Or use the
      demo picker for cookie-only sandbox access.
    </p>
    <nav class="nav">
      <NuxtLink to="/auth/login">Log in</NuxtLink>
      <NuxtLink to="/notary/demo">Demo role picker</NuxtLink>
      <NuxtLink to="/">Home</NuxtLink>
    </nav>
  </div>
</template>

<style scoped>
.wrap {
  max-width: 36rem;
  margin: 0 auto;
  padding: 2.5rem 1.25rem;
  font-family: system-ui, sans-serif;
  line-height: 1.55;
  color: #0f172a;
}

h1 {
  margin: 0 0 0.75rem;
  font-size: 1.5rem;
}

.lede {
  margin: 0 0 1.25rem;
  color: #334155;
}

.hint {
  margin: 0 0 1.25rem;
  font-size: 0.92rem;
  color: #475569;
}

.nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.25rem;
}

.nav a {
  color: #0369a1;
  text-decoration: none;
}

.nav a:hover {
  text-decoration: underline;
}

code {
  font-size: 0.9em;
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: #f1f5f9;
}
</style>
