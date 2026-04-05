<script setup lang="ts">
import { specialistTrackRows } from "~/utils/specialistTracks";

const { record, resetOnboarding, isComplete } = useOnboardingState();

/** Whether mock step-up accepts the fixed demo code (see `/api/auth/demo-info`). */
const authDemoTotp = ref<boolean | null>(null);

onMounted(async () => {
  try {
    const r = await $fetch<{ demoTotpActive: boolean }>("/api/auth/demo-info");
    authDemoTotp.value = r.demoTotpActive;
  } catch {
    authDemoTotp.value = false;
  }
});

function visitorSummary(id: string) {
  if (id.length <= 14) return id;
  return `${id.slice(0, 8)}…${id.slice(-4)}`;
}

async function signOutOnboarding() {
  resetOnboarding();
  await navigateTo("/onboarding", { replace: true });
}

const roles = [
  "Orchestrator routes work across ten virtual specialist roles (Cursor subagents + skills + MCP), not proportional headcount.",
  "Each role is invoked with the right context; routing follows the STA-11 plan document.",
];

const executionReadiness = [
  "When a task is marked ready for execution, list the skill themes and MCP themes for each catalog track in scope (this page mirrors the STA-11 plan table).",
  "Single-track work: one row below applies. Multi-track work: repeat the pairing per track (split subtasks in Paperclip if that keeps the record clear).",
];

const gitPolicy = [
  "Ship changes via pull request into dev (or main per policy).",
  "Board gate: do not merge until the Board explicitly approves.",
];

const verification = [
  "Code review: run checklist / security patterns before calling non-trivial work done.",
  "DevSecOps: when a remote and CI exist, run Snyk / trivy / checkov-class checks on the PR. This sandbox has no remote yet—stub only.",
];
</script>

<template>
  <div class="page">
    <aside v-if="isComplete && record" class="session-strip" aria-label="Session">
      <p>
        <span class="session-label">Recognition:</span>
        device-local storage (this browser).
        <span class="session-label">Visitor ID:</span>
        <code>{{ visitorSummary(record.visitorId) }}</code>
      </p>
      <button type="button" class="sign-out" @click="signOutOnboarding">
        Sign out / reset onboarding
      </button>
    </aside>

    <header class="hero">
      <p class="eyebrow">STA-11 · Virtual specialist proof</p>
      <p class="eyebrow secondary">
        Decentraphon MVP · Story 1 onboarding + Story 2 wallet (board ref:
        STA-48 plan doc).
      </p>
      <h1>Frontend execution surface</h1>
      <p class="lede">
        Nuxt 3 + TypeScript demo for the sandbox repo. Themes below mirror
        <code>docs/VIRTUAL_SPECIALIST_E2E.md</code>.
      </p>
    </header>

    <main class="sections">
      <section class="card wallet-card">
        <h2>Wallet connect (browser extension)</h2>
        <p class="card-lede">
          Aligned with Paperclip UX spec
          <strong>STA-71</strong>
          (<code>s2-wallet-ux</code>): privacy-safe copy, wrong-network guidance,
          inline gate, and a11y notes. Connect / disconnect / silent reconnect;
          switch to Sepolia from the bar; reject or RPC issues map to a small set
          of user-facing messages (no vendor strings or stack traces).
        </p>
        <ClientOnly>
          <WalletConnectBar />
          <WalletGatedAction label="Open wallet-gated preview" />
        </ClientOnly>
      </section>

      <section class="card notary-card">
        <h2>Notary ballots (STA-96)</h2>
        <p class="card-lede">
          Hub and ballot detail per BA
          <strong>STA-94</strong>
          — one visualization DTO for chart + table, blind participation, mock
          <code>POST …/votes</code>. Use
          <NuxtLink to="/notary/demo">/notary/demo</NuxtLink>
          then
          <NuxtLink to="/notary">/notary</NuxtLink>.
        </p>
      </section>

      <section class="card auth-card">
        <h2>Ory / Kratos auth flows (STA-89)</h2>
        <p class="card-lede">
          Native UI + EN/ES strings (BA
          <strong>STA-83</strong>), JSON-first mock BFF per ADR
          <strong>STA-82</strong>
          §7, L2 session vs L3 step-up (§4).
          <template v-if="authDemoTotp === true">
            Demo TOTP for step-up: <code>123456</code>.
          </template>
          <template v-else-if="authDemoTotp === false">
            Mock step-up accepts a fixed demo code only in
            <code>nuxt dev</code> or when
            <code>NUXT_AUTH_ALLOW_DEMO_TOTP=true</code> (never enable that in
            production).
          </template>
          <template v-else> Checking step-up mode… </template>
          Wire to real Kratos self-service flows in production; Board PR gate
          unchanged.
        </p>
        <ClientOnly>
          <AuthSessionPanel />
          <nav class="auth-links" aria-label="Auth demos">
            <NuxtLink to="/auth/login">Sign in</NuxtLink>
            <NuxtLink to="/auth/register">Register</NuxtLink>
            <NuxtLink to="/auth/recovery">Recovery</NuxtLink>
            <NuxtLink to="/auth/step-up">Step-up</NuxtLink>
          </nav>
          <SensitiveActionDemo />
        </ClientOnly>
      </section>

      <section class="card">
        <h2>Ten-role routing</h2>
        <ul>
          <li v-for="(line, i) in roles" :key="i">{{ line }}</li>
        </ul>
      </section>

      <section class="card">
        <h2>Execution readiness — skill + MCP themes (STA-27-B)</h2>
        <p class="card-lede">
          Pairings match the
          <strong>Ten virtual roles — routing</strong>
          table in the STA-11 plan document (paraphrase allowed in issue text if
          meaning aligns).
        </p>
        <ul class="checklist">
          <li v-for="(line, i) in executionReadiness" :key="i">{{ line }}</li>
        </ul>
        <div class="table-wrap">
          <table class="theme-table">
            <thead>
              <tr>
                <th scope="col">Track</th>
                <th scope="col">Focus</th>
                <th scope="col">Skill themes</th>
                <th scope="col">MCP themes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in specialistTrackRows" :key="row.track">
                <th scope="row">{{ row.track }}</th>
                <td>{{ row.focus }}</td>
                <td>{{ row.skillThemes }}</td>
                <td>{{ row.mcpThemes || "—" }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>Git policy</h2>
        <ul>
          <li>
            Branches: implement on <code>feature/*</code> or <code>fix/*</code> only.
          </li>
          <li v-for="(line, i) in gitPolicy" :key="i">{{ line }}</li>
        </ul>
      </section>

      <section class="card">
        <h2>Verification stubs</h2>
        <ul>
          <li v-for="(line, i) in verification" :key="i">{{ line }}</li>
        </ul>
      </section>

      <ComplianceDemoSection />
    </main>
  </div>
</template>

<style scoped>
.session-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 1.25rem;
  padding: 0.65rem 1rem;
  border-radius: 10px;
  background: #fff;
  border: 1px solid rgb(226 232 240 / 0.95);
  box-shadow: 0 1px 2px rgb(15 23 42 / 5%);
  font-size: 0.88rem;
  color: #334155;
}

.session-strip p {
  margin: 0;
}

.session-label {
  font-weight: 600;
  color: #0f172a;
  margin-right: 0.25rem;
}

.sign-out {
  font: inherit;
  font-size: 0.85rem;
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  cursor: pointer;
}

.sign-out:hover {
  background: #f1f5f9;
}

.page {
  min-height: 100vh;
  margin: 0 auto;
  max-width: min(56rem, 100%);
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
  margin-bottom: 2rem;
}

.eyebrow {
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
}

.eyebrow.secondary {
  text-transform: none;
  letter-spacing: normal;
  font-size: 0.85rem;
}

.wallet-card :deep(.wallet-bar) {
  box-shadow: none;
  border: 1px dashed rgb(203 213 225);
  background: #fafafa;
}

.auth-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  margin: 0.5rem 0 0.25rem;
  font-size: 0.9rem;
}

.auth-links a {
  color: #0369a1;
  text-decoration: none;
}

.auth-links a:hover {
  text-decoration: underline;
}

h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(1.75rem, 4vw, 2.25rem);
  font-weight: 700;
}

.lede {
  margin: 0;
  color: #334155;
  font-size: 1.05rem;
}

.sections {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 1.25rem 1.35rem;
  box-shadow:
    0 1px 2px rgb(15 23 42 / 6%),
    0 4px 12px rgb(15 23 42 / 6%);
  border: 1px solid rgb(226 232 240 / 0.9);
}

.card h2 {
  margin: 0 0 0.65rem;
  font-size: 1.05rem;
  font-weight: 600;
  color: #0f172a;
}

.card-lede {
  margin: 0 0 0.75rem;
  color: #334155;
  font-size: 0.95rem;
}

.checklist {
  margin: 0 0 1rem;
  padding-left: 1.2rem;
  color: #334155;
  font-size: 0.95rem;
}

.checklist li {
  margin-bottom: 0.45rem;
}

.table-wrap {
  overflow-x: auto;
  margin: 0 -0.15rem;
  border-radius: 8px;
  border: 1px solid rgb(226 232 240 / 0.95);
}

.theme-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
  text-align: left;
}

.theme-table th,
.theme-table td {
  padding: 0.55rem 0.65rem;
  vertical-align: top;
  border-bottom: 1px solid rgb(241 245 249);
}

.theme-table thead th {
  background: #f8fafc;
  font-weight: 600;
  color: #0f172a;
  border-bottom-color: rgb(226 232 240);
}

.theme-table tbody th[scope="row"] {
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
}

.theme-table tbody tr:last-child th,
.theme-table tbody tr:last-child td {
  border-bottom: none;
}

ul {
  margin: 0;
  padding-left: 1.2rem;
}

li {
  margin-bottom: 0.45rem;
}

li:last-child {
  margin-bottom: 0;
}

:deep(code) {
  font-size: 0.9em;
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: #f1f5f9;
  color: #0f172a;
}
</style>
