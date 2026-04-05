<script setup lang="ts">
useHead({ title: "Notary demo — role" });

const roleCookie = useCookie("notary_demo_role", {
  path: "/",
  sameSite: "lax",
  maxAge: 60 * 60 * 8,
});
const nidCookie = useCookie("notary_demo_nid", {
  path: "/",
  sameSite: "lax",
  maxAge: 60 * 60 * 8,
});

const viewers = [
  { id: "n1", label: "Notary Chen (n1)" },
  { id: "n2", label: "Notary Okonkwo (n2)" },
  { id: "n3", label: "Notary Patel (n3) — not yet voted on alpha" },
  { id: "n4", label: "Notary Silva (n4)" },
];

function becomeNotary() {
  roleCookie.value = "notary";
  if (!nidCookie.value) nidCookie.value = "n1";
}

function becomeNonNotary() {
  roleCookie.value = "member";
  nidCookie.value = null;
}

function clearDemo() {
  roleCookie.value = null;
  nidCookie.value = null;
}
</script>

<template>
  <div class="wrap">
    <h1>Notary demo — session</h1>
    <p class="lede">
      Mock stand-in for server-side notary membership. Cookies
      <code>notary_demo_role</code>
      and
      <code>notary_demo_nid</code>
      are read by Nitro handlers and by route middleware so UI and API stay
      aligned.
    </p>

    <section class="card">
      <h2>Pick viewer</h2>
      <label class="field">
        <span>Notary identity (for “your vote” row)</span>
        <select v-model="nidCookie">
          <option disabled value="">—</option>
          <option v-for="v in viewers" :key="v.id" :value="v.id">
            {{ v.label }}
          </option>
        </select>
      </label>
    </section>

    <section class="actions card">
      <button type="button" class="primary" @click="becomeNotary">
        Set role: notary (keep viewer id)
      </button>
      <button type="button" @click="becomeNonNotary">
        Set role: non-notary (API + hub blocked)
      </button>
      <button type="button" class="ghost" @click="clearDemo">Clear cookies</button>
    </section>

    <p class="hint">
      Current:
      <strong>{{ roleCookie ?? "∅" }}</strong>
      · viewer
      <strong>{{ nidCookie ?? "∅" }}</strong>
    </p>

    <nav class="nav">
      <NuxtLink to="/notary">Open notary hub</NuxtLink>
      <NuxtLink to="/">Home</NuxtLink>
    </nav>
  </div>
</template>

<style scoped>
.wrap {
  max-width: 40rem;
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

h2 {
  margin: 0 0 0.65rem;
  font-size: 1rem;
}

.lede {
  margin: 0 0 1.25rem;
  color: #334155;
}

.card {
  background: #fff;
  border: 1px solid rgb(226 232 240);
  border-radius: 10px;
  padding: 1rem 1.15rem;
  margin-bottom: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.9rem;
}

.field select {
  font: inherit;
  padding: 0.4rem 0.5rem;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
}

.actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.5rem;
}

button {
  font: inherit;
  padding: 0.5rem 0.85rem;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  cursor: pointer;
}

button.primary {
  background: #0369a1;
  border-color: #0369a1;
  color: #fff;
}

button.ghost {
  background: transparent;
}

.hint {
  font-size: 0.88rem;
  color: #475569;
  margin: 0 0 1rem;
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
  font-size: 0.88em;
  padding: 0.08em 0.3em;
  border-radius: 4px;
  background: #f1f5f9;
}
</style>
