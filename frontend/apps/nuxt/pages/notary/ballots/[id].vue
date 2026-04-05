<script setup lang="ts">
import type { BallotVisualizationDto } from "~/types/notary-viz";

const route = useRoute();
const id = computed(() => {
  const raw = route.params.id;
  return typeof raw === "string" ? raw : Array.isArray(raw) ? raw[0] : "";
});

const { getVisualization, castVote } = useNotaryBallotsApi();
const { canUseElevatedSession } = useAuthSession();

const viz = ref<BallotVisualizationDto | null>(null);
const loadError = ref<string | null>(null);
const pending = ref(true);
const tab = ref<"graph" | "table">("graph");
const voteBusy = ref(false);
const voteError = ref<string | null>(null);

async function load() {
  if (!id.value) return;
  pending.value = true;
  loadError.value = null;
  try {
    viz.value = await getVisualization(id.value);
  } catch (e: unknown) {
    loadError.value =
      e && typeof e === "object" && "statusMessage" in e
        ? String((e as { statusMessage?: string }).statusMessage)
        : "Could not load ballot.";
    viz.value = null;
  } finally {
    pending.value = false;
  }
}

watch(id, () => {
  void load();
});

onMounted(() => {
  void load();
});

function formatWhen(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const selfVoteLabel = computed(() => {
  const v = viz.value;
  if (!v?.selfVote) return null;
  return (
    v.totals.find((t) => t.optionId === v.selfVote!.optionId)?.label ?? null
  );
});

async function submitVote(optionId: string) {
  if (!viz.value || viz.value.status !== "open" || !id.value) return;
  if (!canUseElevatedSession.value) return;
  voteBusy.value = true;
  voteError.value = null;
  try {
    viz.value = await castVote(id.value, optionId);
  } catch (e: unknown) {
    const msg =
      e && typeof e === "object" && "data" in e
        ? String((e as { data?: { message?: string } }).data?.message ?? "")
        : "";
    voteError.value = msg || "Vote failed.";
  } finally {
    voteBusy.value = false;
  }
}
</script>

<template>
  <div class="page">
    <header class="hero">
      <nav class="crumb">
        <NuxtLink to="/notary">Ballots</NuxtLink>
        <span aria-hidden="true">/</span>
        <span>Detail</span>
      </nav>
      <p v-if="pending" class="muted">Loading…</p>
      <template v-else-if="viz">
        <h1>{{ viz.title }}</h1>
        <p class="meta">
          <span :class="['pill', viz.status]">{{ viz.status }}</span>
          <span class="deadline">Deadline {{ formatWhen(viz.deadline) }}</span>
        </p>
      </template>
      <p v-else-if="loadError" class="err">{{ loadError }}</p>
    </header>

    <main v-if="viz" class="stack">
      <section class="card">
        <h2>Participation</h2>
        <NotaryParticipationTable :rows="viz.notaryParticipation" />
      </section>

      <section class="card">
        <div class="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'graph'"
            :class="{ on: tab === 'graph' }"
            @click="tab = 'graph'"
          >
            Graph
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="tab === 'table'"
            :class="{ on: tab === 'table' }"
            @click="tab = 'table'"
          >
            Table
          </button>
        </div>
        <NotaryBallotTotalsChart v-if="tab === 'graph'" :totals="viz.totals" />
        <NotaryBallotTotalsTable v-else :totals="viz.totals" />
      </section>

      <section class="card">
        <h2>Your vote</h2>
        <template v-if="viz?.status === 'closed'">
          <p class="muted read-only">This ballot is closed (read-only).</p>
          <p v-if="selfVoteLabel" class="self">
            You recorded:
            <strong>{{ selfVoteLabel }}</strong>
          </p>
        </template>
        <template v-else>
          <p v-if="!canUseElevatedSession" class="muted">
            Step up to AAL2 to cast a vote (J2.3). Use
            <NuxtLink :to="{ path: '/auth/step-up', query: { redirect: route.fullPath } }">
              step-up
            </NuxtLink>
            , then return. Demo-only viewers can also tune identity on
            <NuxtLink to="/notary/demo">demo session</NuxtLink>.
          </p>
          <template v-else>
            <p v-if="viz?.selfVote" class="self">
              You voted:
              <strong>{{ selfVoteLabel }}</strong>
            </p>
            <p v-if="voteError" class="err">{{ voteError }}</p>
            <div class="actions">
              <button
                type="button"
                class="btn approve"
                :disabled="voteBusy || !!viz?.selfVote"
                @click="submitVote('opt-yes')"
              >
                Approve
              </button>
              <button
                type="button"
                class="btn reject"
                :disabled="voteBusy || !!viz?.selfVote"
                @click="submitVote('opt-no')"
              >
                Reject
              </button>
              <button
                type="button"
                class="btn abstain"
                :disabled="voteBusy || !!viz?.selfVote"
                @click="submitVote('opt-abs')"
              >
                Abstain
              </button>
            </div>
          </template>
        </template>
      </section>

      <nav class="foot">
        <NuxtLink to="/notary">Back to hub</NuxtLink>
      </nav>
    </main>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  margin: 0 auto;
  max-width: min(48rem, 100%);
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

.crumb {
  font-size: 0.85rem;
  margin-bottom: 0.75rem;
}

.crumb a {
  color: #334155;
  font-weight: 600;
}

.hero h1 {
  margin: 0 0 0.5rem;
  font-size: 1.5rem;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  align-items: center;
  margin: 0;
  font-size: 0.88rem;
  color: #64748b;
}

.pill {
  display: inline-block;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pill.open {
  background: #d1fae5;
  color: #065f46;
}

.pill.closed {
  background: #e2e8f0;
  color: #475569;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 1.15rem 1.1rem;
  border: 1px solid rgb(226 232 240 / 0.95);
  box-shadow: 0 4px 12px rgb(15 23 42 / 6%);
}

.card h2 {
  margin: 0 0 0.65rem;
  font-size: 1.05rem;
}

.hint {
  margin: 0 0 0.65rem;
  font-size: 0.85rem;
  color: #64748b;
}

.hint a {
  color: #0369a1;
  font-weight: 600;
}

.tabs {
  display: flex;
  gap: 0.35rem;
  margin-bottom: 1rem;
}

.tabs button {
  font: inherit;
  cursor: pointer;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #475569;
  padding: 0.35rem 0.75rem;
  border-radius: 8px;
}

.tabs button.on {
  background: #0f172a;
  color: #fff;
  border-color: #0f172a;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.btn {
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
  padding: 0.45rem 0.85rem;
  border: 1px solid transparent;
  font-weight: 600;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn.approve {
  background: #059669;
  color: #fff;
}

.btn.reject {
  background: #dc2626;
  color: #fff;
}

.btn.abstain {
  background: #e2e8f0;
  color: #334155;
}

.muted {
  color: #64748b;
  margin: 0;
}

.muted a {
  color: #0f172a;
  font-weight: 600;
}

.read-only {
  font-weight: 600;
}

.self {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
}

.err {
  color: #991b1b;
  margin: 0.5rem 0 0;
  font-size: 0.88rem;
}

.foot {
  padding-top: 0.25rem;
}

.foot a {
  color: #0f172a;
  font-weight: 600;
}
</style>
